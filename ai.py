import os
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

# Configure Google Gemini
genai.configure(api_key=os.getenv("GOOGLE_API_KEY"))

# MODE 1: THE LIBRARIAN
def analyze_ticket(title, description):
    model = genai.GenerativeModel('gemini-2.5-flash') 
    
    prompt = f"""
    You are a project manager. 
    Classify the following bug report into a Priority (High/Medium/Low) and a Category (Frontend/Backend/Database/UI).
    Return ONLY the string format: "Priority, Category". Do not add any other text.
    
    Bug Title: {title}
    Bug Description: {description}
    """

    try:
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as e:
        print(f"AI Error (Analyze): {e}") 
        return "Medium, General"

# MODE 2: THE ENGINEER
def generate_fix(title, description):
    model = genai.GenerativeModel('gemini-2.5-flash')
    
    prompt = f"""
    You are a senior software engineer. 
    A user has reported a bug. Analyze it and provide a specific CODE FIX.
    Provide the answer in this format:
    1. Brief explanation (1 sentence).
    2. The Code Snippet to fix it.
    
    Bug Title: {title}
    Bug Details: {description}
    """

    try:
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as e:
        print(f"AI Error (Fix): {e}")
        return "I could not generate a fix at this time."
    
# Inside Smart-Track/ai.py

def analyze_ticket(title, description):
    model = genai.GenerativeModel("gemini-2.5-flash")
    
    # Updated Prompt to force specific Categories
    prompt = (
        f"Analyze this software bug report.\n"
        f"Title: {title}\n"
        f"Description: {description}\n\n"
        f"Respond with exactly two words separated by a comma: 'Priority, Category'.\n"
        f"1. Priority must be one of: [Low, Medium, High, Critical]\n"
        f"2. Category must be one of: [Frontend, Backend, Database, UI/UX, Security, DevOps, Network]\n"
        f"Example Response: High, Backend"
    )
    
    response = model.generate_content(prompt)
    return response.text.strip()