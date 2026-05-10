const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const themeToggle = document.getElementById('theme-toggle');

// Dark Mode Logic
themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('dark-mode');
  const isDark = document.body.classList.contains('dark-mode');
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
});

if (localStorage.getItem('theme') === 'dark') {
  document.body.classList.add('dark-mode');
}

// Array to store the conversation history for the API
let conversationHistory = [];

form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  // 1. Add user message to UI and history
  appendMessage('user', userMessage);
  conversationHistory.push({ role: 'user', text: userMessage });
  input.value = '';

  // 2. Show temporary "Thinking..." message
  const thinkingMsg = appendMessage('bot', 'Thinking...');

  try {
    // 3. Send request to backend
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversation: conversationHistory })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Server error');
    }

    const data = await response.json();
    
    if (data.result) {
      thinkingMsg.innerHTML = ''; // Bersihkan tulisan "Thinking..."
      // 4. Update message with formatting
      renderMarkdown(thinkingMsg, data.result);
      // Add bot response to history (using 'model' role as per Gemini API spec)
      conversationHistory.push({ role: 'model', text: data.result });
    } else {
      throw new Error('No result');
    }
  } catch (error) {
    console.error('Error:', error);
    thinkingMsg.innerHTML = `<span style="color: #e74c3c;">⚠️ Error: ${error.message}</span>`;
  }
});

function renderMarkdown(element, text) {
  // Menggunakan marked.js untuk merender markdown dan DOMPurify untuk keamanan
  const htmlContent = marked.parse(text);
  element.innerHTML = DOMPurify.sanitize(htmlContent);
}

function appendMessage(sender, text) {
  const wrapper = document.createElement('div');
  wrapper.classList.add('message-wrapper', sender);

  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  
  if (sender === 'user') {
    msg.textContent = text;
  } else {
    renderMarkdown(msg, text);
  }

  wrapper.appendChild(msg);
  chatBox.appendChild(wrapper);
  chatBox.scrollTop = chatBox.scrollHeight;
  return msg; 
}
