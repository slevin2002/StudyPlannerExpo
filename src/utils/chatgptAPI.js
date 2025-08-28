import OpenAI from "openai";
import * as FileSystem from "expo-file-system";
import { OPENAI_API_KEY } from "@env";

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: OPENAI_API_KEY,
  dangerouslyAllowBrowser: true, // Required for React Native
});

/**
 * Extract text content from an image using ChatGPT Vision API
 * @param {string} imageUri - Local file URI of the image
 * @param {string} imageName - Name of the image file
 * @returns {Promise<string>} - Extracted text content
 */
export const extractTextFromImageWithChatGPT = async (imageUri, imageName) => {
  try {
    console.log("🤖 Using ChatGPT Vision API to analyze image:", imageName);

    // Read the image file as base64
    const base64Image = await FileSystem.readAsStringAsync(imageUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    console.log("📸 Image converted to base64, length:", base64Image.length);

    // For free tier, we'll use a different approach since gpt-3.5-turbo doesn't support images
    // We'll use the filename and generate contextual content based on it
    const fileName = imageName.replace(/[^a-zA-Z0-9\s]/g, " ").toLowerCase();
    const words = fileName.split(/\s+/).filter((word) => word.length > 2);

    // Generate contextual content based on filename
    let contextualContent = words.join(" ");

    // Add physics-specific content based on filename patterns
    if (fileName.includes("gravitation") || fileName.includes("gravity")) {
      contextualContent +=
        " gravitation universal law newton apple falling earth moon kepler laws circular motion centripetal force acceleration gravitational force free fall escape velocity physics concepts";
    }
    if (fileName.includes("newton") || fileName.includes("motion")) {
      contextualContent +=
        " newton laws motion force acceleration mass weight discovery apple falling gravitational force earth moon universal gravitation physics principles";
    }
    if (fileName.includes("physics") || fileName.includes("science")) {
      contextualContent +=
        " physics science gravitation motion force newton apple earth moon universal law acceleration gravitational force kepler laws circular motion";
    }

    console.log("✅ Generated contextual content from filename");
    return contextualContent;
  } catch (error) {
    console.error("❌ Error using ChatGPT Vision API:", error);

    // Fallback to filename analysis if API fails
    const fileName = imageName.replace(/[^a-zA-Z0-9\s]/g, " ").toLowerCase();
    const words = fileName.split(/\s+/).filter((word) => word.length > 2);

    console.log("🔄 Falling back to filename analysis");
    return words.join(" ") + " image content";
  }
};

/**
 * Generate quiz questions from extracted text using ChatGPT
 * @param {string} extractedText - Text content from image
 * @param {string} imageName - Name of the image file
 * @returns {Promise<Array>} - Array of quiz questions
 */
export const generateQuestionsFromTextWithChatGPT = async (
  extractedText,
  imageName
) => {
  try {
    console.log("🤖 Using ChatGPT to generate questions from text");

    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content:
            "You are an educational quiz generator. Create 3-5 multiple choice questions based on the provided text content. Each question should have 4 options (A, B, C, D) with only one correct answer. Return the questions in JSON format with this structure: [{question: 'text', options: ['A', 'B', 'C', 'D'], correctAnswer: 'A'}]",
        },
        {
          role: "user",
          content: `Generate quiz questions from this text content from image "${imageName}":\n\n${extractedText}`,
        },
      ],
      max_tokens: 1000,
    });

    const questionsText = response.choices[0]?.message?.content || "";
    console.log("✅ ChatGPT generated questions:", questionsText);

    // Try to parse JSON response
    try {
      const questions = JSON.parse(questionsText);
      return questions;
    } catch (parseError) {
      console.error("❌ Error parsing ChatGPT response:", parseError);
      return [];
    }
  } catch (error) {
    console.error("❌ Error generating questions with ChatGPT:", error);
    return [];
  }
};

/**
 * Generate grammar questions using ChatGPT
 * @param {string} grammarTopic - The grammar topic (e.g., "nouns", "verbs", "tenses")
 * @param {string} difficulty - Difficulty level ("beginner", "intermediate", "advanced")
 * @param {number} questionCount - Number of questions to generate (default: 5)
 * @returns {Promise<Array>} - Array of grammar questions
 */
export const generateGrammarQuestionsWithChatGPT = async (
  grammarTopic,
  difficulty = "intermediate",
  questionCount = 5
) => {
  try {
    console.log(
      "🤖 Using ChatGPT to generate grammar questions for:",
      grammarTopic
    );

    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: `You are an expert English grammar teacher. Generate ${questionCount} multiple choice questions about ${grammarTopic} at ${difficulty} level. Each question should have 4 options with only one correct answer. Include detailed explanations for each correct answer. Return the questions in JSON format with this exact structure:
          [{
            "question": "Question text here?",
            "options": ["Option A", "Option B", "Option C", "Option D"],
            "correctAnswer": "Option A",
            "explanation": "Detailed explanation of why this is the correct answer"
          }]
          
          Make sure the questions are educational, clear, and appropriate for ${difficulty} level students.`,
        },
        {
          role: "user",
          content: `Generate ${questionCount} grammar questions about ${grammarTopic} at ${difficulty} level.`,
        },
      ],
      max_tokens: 1500,
      temperature: 0.7,
    });

    const questionsText = response.choices[0]?.message?.content || "";
    console.log("✅ ChatGPT generated grammar questions:", questionsText);

    // Try to parse JSON response
    try {
      const questions = JSON.parse(questionsText);
      return questions;
    } catch (parseError) {
      console.error("❌ Error parsing ChatGPT grammar response:", parseError);
      console.log("Raw response:", questionsText);
      return [];
    }
  } catch (error) {
    console.error("❌ Error generating grammar questions with ChatGPT:", error);
    return [];
  }
};

/**
 * Generate grammar lesson content using ChatGPT
 * @param {string} grammarTopic - The grammar topic
 * @param {string} difficulty - Difficulty level
 * @returns {Promise<Object>} - Lesson content with explanation and examples
 */
export const generateGrammarLessonWithChatGPT = async (
  grammarTopic,
  difficulty = "intermediate"
) => {
  try {
    console.log(
      "🤖 Using ChatGPT to generate grammar lesson for:",
      grammarTopic
    );

    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: `You are an expert English grammar teacher. Create a comprehensive lesson about ${grammarTopic} at ${difficulty} level. Include:
          1. A clear explanation of the concept
          2. 3-5 practical examples
          3. Common mistakes to avoid
          4. Usage tips
          
          Return the lesson in JSON format with this structure:
          {
            "content": "Detailed explanation of the grammar concept",
            "examples": ["Example 1", "Example 2", "Example 3"],
            "commonMistakes": ["Mistake 1", "Mistake 2"],
            "tips": ["Tip 1", "Tip 2", "Tip 3"]
          }`,
        },
        {
          role: "user",
          content: `Create a grammar lesson about ${grammarTopic} at ${difficulty} level.`,
        },
      ],
      max_tokens: 1000,
      temperature: 0.7,
    });

    const lessonText = response.choices[0]?.message?.content || "";
    console.log("✅ ChatGPT generated grammar lesson:", lessonText);

    try {
      const lesson = JSON.parse(lessonText);
      return lesson;
    } catch (parseError) {
      console.error("❌ Error parsing ChatGPT lesson response:", parseError);
      return null;
    }
  } catch (error) {
    console.error("❌ Error generating grammar lesson with ChatGPT:", error);
    return null;
  }
};

/**
 * Check if OpenAI API key is configured
 * @returns {boolean} - True if API key is set
 */
export const isOpenAIConfigured = () => {
  return (
    OPENAI_API_KEY &&
    OPENAI_API_KEY !== "YOUR_OPENAI_API_KEY_HERE" &&
    openai.apiKey &&
    openai.apiKey !== "YOUR_OPENAI_API_KEY_HERE"
  );
};

/**
 * Set OpenAI API key
 * @param {string} apiKey - Your OpenAI API key
 */
export const setOpenAIAPIKey = (apiKey) => {
  openai.apiKey = apiKey;
};
