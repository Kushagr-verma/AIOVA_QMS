import os

from dotenv import load_dotenv
from groq import Groq


# Load the variables stored in our .env file
load_dotenv()

# Get the Groq API key from the environment
api_key = os.getenv("GROQ_API_KEY")

# Create a connection to Groq
client = Groq(api_key=api_key)


# Send a question to the Gemma AI model
response = client.chat.completions.create(
    model="llama-3.3-70b-versatile",   #this tells the groq to use the gemma ai
    messages=[
        {
            "role": "user",
            "content": "Explain what a pharmaceutical customer complaint is in one simple sentence."
        }
    ]
)


# Print the AI's answer
print(response.choices[0].message.content)