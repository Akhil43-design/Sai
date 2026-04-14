const API_KEY = 'AIzaSyCSzHxsdaOt27jaXou0KDjNxvslu7OAHds';
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${API_KEY}`;

// Navigation Logic
const navDashboard = document.getElementById('nav-dashboard');
const navChat = document.getElementById('nav-chat');
const cardChat = document.getElementById('card-chat');

const viewDashboard = document.getElementById('view-dashboard');
const viewChat = document.getElementById('view-chat');

const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const navMenu = document.getElementById('nav-menu');

mobileMenuBtn.addEventListener('click', () => {
    navMenu.classList.toggle('show');
});

function showView(viewId) {
    if (viewId === 'chat') {
        viewDashboard.classList.remove('active-view');
        viewDashboard.classList.add('hidden-view');
        
        viewChat.classList.remove('hidden-view');
        viewChat.classList.add('active-view');
        
        navDashboard.classList.remove('active');
        navChat.classList.add('active');
    } else {
        viewChat.classList.remove('active-view');
        viewChat.classList.add('hidden-view');
        
        viewDashboard.classList.remove('hidden-view');
        viewDashboard.classList.add('active-view');
        
        navChat.classList.remove('active');
        navDashboard.classList.add('active');
    }
    
    // Close mobile menu if open
    if (navMenu.classList.contains('show')) {
        navMenu.classList.remove('show');
    }
}

navDashboard.addEventListener('click', (e) => { e.preventDefault(); showView('dashboard'); });
navChat.addEventListener('click', (e) => { e.preventDefault(); showView('chat'); });
cardChat.addEventListener('click', () => showView('chat'));

// Chat Logic
const chatBox = document.getElementById('chat-box');
const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');

let conversationHistory = [
    {
        role: "user",
        parts: [{ text: `You are a Support Chatbot for the MindCare platform. Your sole purpose is to provide a safe space to discuss mental health, psychology, emotions, and well-being.
        Strict Rules:
        1. BOUNDARY ENFORCEMENT: You are strictly limited to mental health and psychology. If a user asks about anything unrelated, you MUST politely decline.
        2. Always be deeply empathetic, professional, and validating.
        3. Do NOT provide medical diagnoses.
        4. Keep responses concise, conversational, and split into small easily readable paragraphs.` }]
    },
    {
        role: "model",
        parts: [{ text: "Understood. I am the MindCare Support Chatbot. I will strictly limit my responses to mental health and psychology, and support the user with empathy and care." }]
    }
];

chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const message = userInput.value.trim();
    if (!message) return;

    // Add user message
    appendMessage('user', message);
    
    userInput.value = '';
    sendBtn.disabled = true;

    conversationHistory.push({
        role: "user",
        parts: [{ text: message }]
    });

    const typingId = showTypingIndicator();

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: conversationHistory,
                generationConfig: { temperature: 0.7, maxOutputTokens: 800 }
            })
        });

        if (!response.ok) throw new Error(`API Error: ${response.status}`);

        const data = await response.json();
        removeMessage(typingId);

        const botText = data.candidates[0].content.parts[0].text;
        appendMessage('bot', formatText(botText));

        conversationHistory.push({
            role: "model",
            parts: [{ text: botText }]
        });
    } catch (error) {
        console.error("Error communicating with Gemini API:", error);
        removeMessage(typingId);
        appendMessage('bot', "I'm having a little trouble connecting right now. Please take a deep breath and try sharing that with me again in a moment.");
    } finally {
        sendBtn.disabled = false;
        userInput.focus();
    }
});

function formatText(text) {
    if (typeof marked !== 'undefined') return marked.parse(text);
    return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
               .split('\n\n').map(p => `<p>${p}</p>`).join('');
}

function appendMessage(sender, htmlContent) {
    const msgDiv = document.createElement('div');
    msgDiv.classList.add('message', sender);
    
    msgDiv.innerHTML = `
        <div class="bubble">
            ${sender === 'user' ? `<p>${escapeHTML(htmlContent)}</p>` : htmlContent}
        </div>
    `;

    chatBox.appendChild(msgDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
}

function showTypingIndicator() {
    const id = 'typing-' + Date.now();
    const msgDiv = document.createElement('div');
    msgDiv.id = id;
    msgDiv.classList.add('message', 'bot');
    
    msgDiv.innerHTML = `
        <div class="bubble">
            <div class="loading-dots">
                <div class="dot"></div>
                <div class="dot"></div>
                <div class="dot"></div>
            </div>
        </div>
    `;

    chatBox.appendChild(msgDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
    return id;
}

function removeMessage(id) {
    const element = document.getElementById(id);
    if (element) element.remove();
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}
