# Study Planner Expo App

A comprehensive study planning app built with React Native and Expo.

## Features

### Core Features

- Study planning and scheduling
- Timer functionality
- Flashcards for memorization
- Quiz system
- Notes taking
- Progress tracking

### English Grammar Module

- **Interactive Grammar Lessons**: Learn parts of speech, verb tenses, sentence structure, and punctuation
- **Practice Exercises**: Test your knowledge with multiple-choice questions
- **Progress Tracking**: Monitor your learning progress across different grammar topics
- **Cloud AI-Powered Content**: Generate dynamic grammar questions and enhanced lessons using multiple cloud AI providers

#### Cloud AI Features (English Grammar)

- **Multiple AI Providers**: Support for Google Cloud AI, Azure OpenAI, AWS Bedrock, and Anthropic Claude
- **Dynamic Question Generation**: Generate new grammar questions based on difficulty level
- **Enhanced Lesson Content**: Get AI-generated explanations, examples, common mistakes, and tips
- **Difficulty Levels**: Choose from beginner, intermediate, or advanced difficulty
- **Easy Configuration**: Simple setup process for each cloud AI provider
- **Real-time AI Integration**: Uses your chosen cloud AI provider for intelligent content generation

## Setup

1. Clone the repository
2. Install dependencies: `npm install`
3. Run the app: `npm start`

## Cloud AI Configuration

To use the AI-powered grammar features, you can choose from multiple cloud AI providers:

### Supported Providers

1. **Google Cloud AI (Vertex AI)**

   - Use Google's PaLM or Gemini models
   - Setup: [Google Cloud Console](https://cloud.google.com/vertex-ai)

2. **Azure OpenAI**

   - Use OpenAI models through Azure
   - Setup: [Azure OpenAI Service](https://azure.microsoft.com/en-us/products/cognitive-services/openai-service)

3. **AWS Bedrock**

   - Use Claude, Llama, and other models
   - Setup: [AWS Bedrock](https://aws.amazon.com/bedrock/)

4. **Anthropic Claude**
   - Direct access to Claude models
   - Setup: [Anthropic Console](https://console.anthropic.com/)

### Configuration Steps

1. Choose your preferred cloud AI provider
2. Follow the provider-specific setup instructions in the app
3. Navigate to Settings → Cloud AI Settings
4. Configure your API key and endpoint
5. The app will show "Cloud AI Ready" status when configured
6. Use "Cloud AI Lesson" and "Cloud AI Questions" buttons to generate dynamic content

## Usage

### English Grammar with Cloud AI

1. Navigate to the English Grammar screen
2. Select your preferred difficulty level (beginner/intermediate/advanced)
3. Choose a grammar topic (nouns, verbs, tenses, etc.)
4. Use "Cloud AI Lesson" to generate enhanced lesson content
5. Use "Cloud AI Questions" to generate new practice questions
6. Practice with the generated content and track your progress

## Technologies Used

- React Native
- Expo
- AsyncStorage for data persistence
- Multiple Cloud AI APIs (Google Cloud AI, Azure OpenAI, AWS Bedrock, Anthropic Claude)
- React Native Safe Area Context
- Expo Vector Icons

## Contributing

Feel free to submit issues and enhancement requests!
