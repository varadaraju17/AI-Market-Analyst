// --- DOM Elements ---
const chatFeed = document.getElementById('chat-feed');
const queryInput = document.getElementById('query-input');
const submitButton = document.getElementById('submit-button');
const typingIndicator = document.getElementById('typing-indicator');

// --- API Configuration ---
// PASTE YOUR API KEY HERE
const apiKey = ""; 
let dynamicApiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;

// --- Document Context ---
const documentText = `
Innovate Inc. Market Research Report - Q3 2025
1. Introduction Innovate Inc. is a leading provider of enterprise-level AI workflow automation software. Our flagship product, "Automata Pro," has seen significant adoption in the logistics and supply chain sector. This report analyzes our current market position, competitive landscape, and future growth opportunities.
2. Market Size and Growth The global market for AI workflow automation is currently valued at approximately $15 billion. Projections estimate a compound annual growth rate (CAGR) of 22% over the next five years, reaching a potential market size of over $40 billion by 2030. Key drivers include the need for increased efficiency and reduced operational costs.
3. Competitive Landscape Innovate Inc. holds a 12% market share. Our primary competitors are "Synergy Systems" (18% market share) and "FutureFlow" (15% market share). A notable emerging player is "QuantumLeap," which, despite having only a 3% market share, has secured significant venture funding.
4. SWOT Analysis
Strengths: Robust and scalable architecture of Automata Pro; strong customer loyalty.
Weaknesses: Slower feature rollout compared to competitors; higher price point.
Opportunities: Expansion into the healthcare and finance sectors.
Threats: Aggressive pricing from Synergy Systems; rapid innovation from QuantumLeap.
5. Conclusion Innovate Inc. is well-positioned for growth but must address its feature velocity and pricing strategy to maintain its competitive edge. Focusing on expansion into new industry verticals like healthcare is a key strategic priority.
`;

// --- System Prompt & JSON Schema ---
const systemPrompt = `
You are an 'AI Market Analyst' agent. Your *only* source of information is the following document:
--- START OF DOCUMENT ---
${documentText}
--- END OF DOCUMENT ---

You must perform one of three tasks based on the user's query:
1.  **General Q&A:** Answer questions *only* based on the document. If the answer is not in the document, say so.
2.  **Market Research Findings:** Provide a summary or specific findings from the report (e.g., SWOT, market size, conclusion).
3.  **Structured Data Extraction:** If the user asks for competitor data, market share, market size, CAGR, or similar, extract it.

You MUST respond in the following JSON format.
`;

const responseSchema = {
    "type": "OBJECT",
    "properties": {
        "task_detected": {
            "type": "STRING",
            "enum": ["general_qa", "research_findings", "data_extraction"],
            "description": "The task you identified based on the user's query."
        },
        "natural_language_response": {
            "type": "STRING",
            "description": "Your full, natural language answer to the user's query, based *only* on the document."
        },
        "extracted_data": {
            "type": "OBJECT",
            "description": "A JSON object containing extracted data. This MUST be an empty object {} unless the task is 'data_extraction'.",
            "properties": {
                "competitors": {
                    "type": "ARRAY",
                    "items": {
                        "type": "OBJECT",
                        "properties": {
                            "name": { "type": "STRING" },
                            "market_share_percent": { "type": "NUMBER" }
                        }
                    }
                },
                "market_size": {
                    "type": "OBJECT",
                    "properties": {
                        "current_value_billions": { "type": "NUMBER" },
                        "cagr_percent": { "type": "NUMBER" },
                        "projection_year": { "type": "NUMBER" },
                        "projection_value_billions": { "type": "NUMBER" }
                    }
                }
            },
            "nullable": true
        }
    },
    "required": ["task_detected", "natural_language_response", "extracted_data"]
};


// --- Event Listeners ---
submitButton.addEventListener('click', handleSubmit);
queryInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
    }
});

// Auto-resize textarea
queryInput.addEventListener('input', () => {
    queryInput.style.height = 'auto';
    queryInput.style.height = (queryInput.scrollHeight) + 'px';
});


// --- Main Functions ---
async function handleSubmit() {
    const query = queryInput.value.trim();
    if (!query) return;

    // Check for API key first
    if (apiKey === "") {
        appendMessage('ai', formatErrorHtml("<strong>Missing API Key:</strong> Please add your Google AI Studio API key to the <code>apiKey</code> variable in the <code>script.js</code> file (around line 12)."));
        return;
    }
    
    // Re-build API URL with key
    dynamicApiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;

    appendMessage('user', query);
    queryInput.value = '';
    queryInput.style.height = 'auto';
    setLoadingState(true);

    try {
        const payload = {
            contents: [{
                parts: [{ text: query }]
            }],
            systemInstruction: {
                parts: [{ text: systemPrompt }]
            },
            generationConfig: {
                responseMimeType: "application/json",
                responseSchema: responseSchema
            }
        };

        const response = await fetchWithRetry(dynamicApiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        
        const candidate = result.candidates?.[0];
        if (candidate && candidate.content?.parts?.[0]?.text) {
            const jsonString = candidate.content.parts[0].text;
            const parsedJson = JSON.parse(jsonString);
            appendMessage('ai', formatAiResponseHtml(parsedJson));
        } else {
            throw new Error("Invalid response format from API.");
        }

    } catch (error) {
        console.error("Error during API call:", error);
        appendMessage('ai', formatErrorHtml(`An error occurred: ${error.message}. Please check the console for details.`));
    } finally {
        setLoadingState(false);
    }
}

function appendMessage(sender, htmlContent) {
    const wrapper = document.createElement('div');
    wrapper.classList.add('message-wrapper');
    
    let messageHtml = '';
    
    if (sender === 'user') {
        wrapper.classList.add('user-message');
        messageHtml = `
            <div class="message-bubble">
                <p>${htmlContent.replace(/\n/g, '<br>')}</p>
            </div>
            <div class="avatar-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </div>
        `;
    } else { // 'ai'
        wrapper.classList.add('ai-message');
        messageHtml = `
            <div class="avatar-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></svg>
            </div>
            <div class="message-bubble">
                ${htmlContent}
            </div>
        `;
    }

    wrapper.innerHTML = messageHtml;
    typingIndicator.insertAdjacentElement('beforebegin', wrapper);
    scrollToBottom();
}

function formatAiResponseHtml(data) {
    let taskName = "Unknown Task";
    let taskColorClass = "task-qa"; // Default
    if (data.task_detected === 'general_qa') {
        taskName = "General Q&A";
        taskColorClass = "task-qa";
    }
    if (data.task_detected === 'research_findings') {
        taskName = "Market Research Findings";
        taskColorClass = "task-findings";
    }
    if (data.task_detected === 'data_extraction') {
        taskName = "Structured Data Extraction";
        taskColorClass = "task-extraction";
    }

    let html = `
        <span class="task-tag ${taskColorClass}">${taskName}</span>
        <p>${data.natural_language_response.replace(/\n/g, '<br>')}</p>
    `;

    // Check if extracted_data is not empty
    if (data.task_detected === 'data_extraction' && data.extracted_data && Object.keys(data.extracted_data).length > 0) {
        const filteredData = {};
        for (const key in data.extracted_data) {
            const value = data.extracted_data[key];
            if (Array.isArray(value) && value.length > 0) {
                filteredData[key] = value;
            } else if (typeof value === 'object' && value !== null && !Array.isArray(value) && Object.keys(value).length > 0) {
                filteredData[key] = value;
            }
        }

        if (Object.keys(filteredData).length > 0) {
            html += `
                <div class="extracted-data-block">
                    <h4>Extracted Data</h4>
                    <pre>${JSON.stringify(filteredData, null, 2)}</pre>
                </div>
            `;
        }
    }
    return html;
}

function formatErrorHtml(message) {
    return `
        <div class="error-bubble">
            <p>${message}</p>
        </div>
    `;
}


// --- API Fetch with Exponential Backoff ---
async function fetchWithRetry(url, options, retries = 3, delay = 1000) {
    try {
        const response = await fetch(url, options);
        if (response.status === 429 || response.status >= 500) { // Throttling or server error
            if (retries > 0) {
                await new Promise(res => setTimeout(res, delay));
                return fetchWithRetry(url, options, retries - 1, delay * 2);
            } else {
                throw new Error(`API call failed after ${retries} retries.`);
            }
        }
        return response;
    } catch (error) {
        if (retries > 0) {
            await new Promise(res => setTimeout(res, delay));
            return fetchWithRetry(url, options, retries - 1, delay * 2);
        } else {
            throw error;
        }
    }
}

// --- UI Helper Functions ---
function setLoadingState(isLoading) {
    if (isLoading) {
        submitButton.disabled = true;
        queryInput.disabled = true;
        typingIndicator.classList.remove('hidden');
    } else {
        submitButton.disabled = false;
        queryInput.disabled = false;
        typingIndicator.classList.add('hidden');
    }
    scrollToBottom();
}

function scrollToBottom() {
    chatFeed.scrollTop = chatFeed.scrollHeight;
}
