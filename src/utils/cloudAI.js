import AsyncStorage from "@react-native-async-storage/async-storage";

// Cloud AI Configuration
const CLOUD_AI_CONFIG = {
  provider: null, // 'google', 'azure', 'aws', 'anthropic'
  apiKey: null,
  endpoint: null,
};

/**
 * Initialize Cloud AI with provider and credentials
 * @param {string} provider - AI provider ('google', 'azure', 'aws', 'anthropic')
 * @param {string} apiKey - API key for the provider
 * @param {string} endpoint - Optional endpoint URL
 */
export const initializeCloudAI = async (provider, apiKey, endpoint = null) => {
  try {
    CLOUD_AI_CONFIG.provider = provider;
    CLOUD_AI_CONFIG.apiKey = apiKey;
    CLOUD_AI_CONFIG.endpoint = endpoint;

    // Save configuration
    await AsyncStorage.setItem(
      "cloud_ai_config",
      JSON.stringify({
        provider,
        apiKey,
        endpoint,
      })
    );

    console.log(`✅ Cloud AI initialized with ${provider}`);
    return true;
  } catch (error) {
    console.error("❌ Error initializing Cloud AI:", error);
    return false;
  }
};

/**
 * Load saved Cloud AI configuration
 */
export const loadCloudAIConfig = async () => {
  try {
    const config = await AsyncStorage.getItem("cloud_ai_config");
    if (config) {
      const parsedConfig = JSON.parse(config);
      CLOUD_AI_CONFIG.provider = parsedConfig.provider;
      CLOUD_AI_CONFIG.apiKey = parsedConfig.apiKey;
      CLOUD_AI_CONFIG.endpoint = parsedConfig.endpoint;
      return true;
    }
    return false;
  } catch (error) {
    console.error("❌ Error loading Cloud AI config:", error);
    return false;
  }
};

/**
 * Check if Cloud AI is configured
 */
export const isCloudAIConfigured = () => {
  return CLOUD_AI_CONFIG.provider && CLOUD_AI_CONFIG.apiKey;
};

/**
 * Test Cloud AI connection
 */
export const testCloudAIConnection = async () => {
  if (!isCloudAIConfigured()) {
    throw new Error("Cloud AI not configured");
  }

  const testPrompt = 'Generate a simple test response: "Hello from Cloud AI!"';

  try {
    let response;

    switch (CLOUD_AI_CONFIG.provider) {
      case "google":
        console.log("🧪 Testing Google AI Studio connection...");
        // First, let's check available models
        await checkAvailableModels();
        response = await generateWithGoogleAI(testPrompt, 50);
        break;
      case "azure":
        response = await generateWithAzureAI(testPrompt, 50);
        break;
      case "aws":
        response = await generateWithAWSBedrock(testPrompt, 50);
        break;
      case "anthropic":
        response = await generateWithAnthropic(testPrompt, 50);
        break;
      default:
        throw new Error(`Unsupported provider: ${CLOUD_AI_CONFIG.provider}`);
    }

    console.log("✅ Cloud AI test successful:", response);
    return { success: true, response };
  } catch (error) {
    console.error("❌ Cloud AI test failed:", error);
    return { success: false, error: error.message };
  }
};

/**
 * Check available models for Google AI Studio
 */
const checkAvailableModels = async () => {
  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models",
      {
        method: "GET",
        headers: {
          "x-goog-api-key": CLOUD_AI_CONFIG.apiKey,
          "Content-Type": "application/json",
        },
      }
    );

    if (response.ok) {
      const data = await response.json();
      console.log(
        "📋 Available models:",
        data.models?.map((m) => m.name) || []
      );
    } else {
      console.log("❌ Could not fetch available models:", response.status);
    }
  } catch (error) {
    console.log("❌ Error checking available models:", error.message);
  }
};

/**
 * Generate grammar questions using Google AI Studio
 */
const generateWithGoogleAI = async (prompt, maxTokens = 2000) => {
  // Try different Google AI Studio endpoints based on available models
  const endpoints = [
    // Google AI Studio (Gemini 2.0 Flash) - Fast and efficient
    {
      url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
      method: "api-key",
    },
    // Google AI Studio (Gemini 1.5 Pro) - High quality
    {
      url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent",
      method: "api-key",
    },
    // Google AI Studio (Gemini 1.5 Flash) - Fast
    {
      url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent",
      method: "api-key",
    },
  ];

  let lastError = null;

  for (const endpoint of endpoints) {
    try {
      let headers = {
        "Content-Type": "application/json",
      };

      let requestBody;

      if (endpoint.method === "api-key") {
        headers["x-goog-api-key"] = CLOUD_AI_CONFIG.apiKey;
      } else if (endpoint.method === "bearer") {
        headers["Authorization"] = `Bearer ${CLOUD_AI_CONFIG.apiKey}`;
      }

      // All Gemini models use the same format
      requestBody = {
        contents: [
          {
            parts: [
              {
                text: prompt,
              },
            ],
          },
        ],
        generationConfig: {
          maxOutputTokens: maxTokens,
          temperature: 0.3,
          topP: 0.8,
          topK: 40,
        },
      };

      console.log(
        `Trying endpoint: ${endpoint.url} with method: ${endpoint.method}`
      );

      const response = await fetch(endpoint.url, {
        method: "POST",
        headers,
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.log(`Response error: ${response.status} - ${errorText}`);
        throw new Error(
          `Google AI API error: ${response.status} - ${errorText}`
        );
      }

      const data = await response.json();
      console.log("Response data:", JSON.stringify(data, null, 2));

      // All Gemini models return the same response format
      return data.candidates[0].content.parts[0].text;
    } catch (error) {
      lastError = error;
      console.log(
        `Failed with endpoint ${endpoint.url} (${endpoint.method}):`,
        error.message
      );
      continue;
    }
  }

  throw lastError || new Error("All Google AI endpoints failed");
};

/**
 * Generate grammar questions using Azure OpenAI
 */
const generateWithAzureAI = async (prompt, maxTokens = 1000) => {
  const endpoint =
    CLOUD_AI_CONFIG.endpoint ||
    "https://YOUR_RESOURCE.openai.azure.com/openai/deployments/YOUR_DEPLOYMENT/chat/completions?api-version=2023-05-15";

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "api-key": CLOUD_AI_CONFIG.apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messages: [
        {
          role: "system",
          content:
            "You are an expert English grammar teacher. Generate educational content in JSON format.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      max_tokens: maxTokens,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    throw new Error(`Azure AI API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
};

/**
 * Generate grammar questions using AWS Bedrock (Claude)
 */
const generateWithAWSBedrock = async (prompt, maxTokens = 1000) => {
  const endpoint =
    CLOUD_AI_CONFIG.endpoint ||
    "https://bedrock-runtime.us-east-1.amazonaws.com/invoke";

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `AWS4-HMAC-SHA256 Credential=${CLOUD_AI_CONFIG.apiKey}`,
      "Content-Type": "application/json",
      "X-Amz-Target":
        "com.amazonaws.bedrock.runtime.model.Anthropic.Claude-v2.invoke",
    },
    body: JSON.stringify({
      prompt: `\n\nHuman: ${prompt}\n\nAssistant:`,
      max_tokens_to_sample: maxTokens,
      temperature: 0.7,
      top_p: 0.8,
    }),
  });

  if (!response.ok) {
    throw new Error(`AWS Bedrock API error: ${response.status}`);
  }

  const data = await response.json();
  return data.completion;
};

/**
 * Generate grammar questions using Anthropic Claude
 */
const generateWithAnthropic = async (prompt, maxTokens = 1000) => {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": CLOUD_AI_CONFIG.apiKey,
      "Content-Type": "application/json",
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-3-sonnet-20240229",
      max_tokens: maxTokens,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Anthropic API error: ${response.status}`);
  }

  const data = await response.json();
  return data.content[0].text;
};

/**
 * Generate grammar questions using Cloud AI
 * @param {string} grammarTopic - The grammar topic
 * @param {string} difficulty - Difficulty level
 * @param {number} questionCount - Number of questions to generate
 * @returns {Promise<Array>} - Array of grammar questions
 */
export const generateGrammarQuestionsWithCloudAI = async (
  grammarTopic,
  difficulty = "intermediate",
  questionCount = 5
) => {
  if (!isCloudAIConfigured()) {
    throw new Error("Cloud AI not configured");
  }

  const prompt = `Generate ${questionCount} unique multiple choice grammar questions specifically about ${grammarTopic} at ${difficulty} level. Focus on different aspects of ${grammarTopic} to ensure variety. Each question should have 4 options with only one correct answer. Include brief explanations for each correct answer. Return ONLY valid JSON with this exact structure (no markdown, no extra text):
  [{
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": "Option A",
    "explanation": "Brief explanation of why this is the correct answer"
  }]
  
  Important: Make each question unique and cover different aspects of ${grammarTopic}. Avoid repetitive questions. Keep explanations concise and make questions appropriate for ${difficulty} level students.`;

  try {
    let response;

    switch (CLOUD_AI_CONFIG.provider) {
      case "google":
        response = await generateWithGoogleAI(prompt);
        break;
      case "azure":
        response = await generateWithAzureAI(prompt);
        break;
      case "aws":
        response = await generateWithAWSBedrock(prompt);
        break;
      case "anthropic":
        response = await generateWithAnthropic(prompt);
        break;
      default:
        throw new Error(`Unsupported provider: ${CLOUD_AI_CONFIG.provider}`);
    }

    // Try to parse JSON response
    try {
      // Clean the response - remove markdown code blocks if present
      let cleanResponse = response.trim();
      if (cleanResponse.startsWith("```json")) {
        cleanResponse = cleanResponse
          .replace(/^```json\n/, "")
          .replace(/\n```$/, "");
      } else if (cleanResponse.startsWith("```")) {
        cleanResponse = cleanResponse
          .replace(/^```\n/, "")
          .replace(/\n```$/, "");
      }

      // Try to fix incomplete JSON by finding the last complete object
      if (cleanResponse.includes("[") && !cleanResponse.endsWith("]")) {
        const lastCompleteBracket = cleanResponse.lastIndexOf("]");
        if (lastCompleteBracket > 0) {
          cleanResponse = cleanResponse.substring(0, lastCompleteBracket + 1);
        }
      }

      const questions = JSON.parse(cleanResponse);
      console.log("✅ Successfully parsed questions:", questions.length);
      return questions;
    } catch (parseError) {
      console.error("❌ Error parsing Cloud AI response:", parseError);
      console.log("Raw response:", response);

      // Try to extract partial JSON as fallback
      try {
        const jsonMatch = response.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          const partialQuestions = JSON.parse(jsonMatch[0]);
          console.log("✅ Parsed partial questions:", partialQuestions.length);
          return partialQuestions;
        }
      } catch (fallbackError) {
        console.error("❌ Fallback parsing also failed:", fallbackError);
      }

      return [];
    }
  } catch (error) {
    console.error("❌ Error generating questions with Cloud AI:", error);
    throw error;
  }
};

/**
 * Generate grammar lesson content using Cloud AI
 * @param {string} grammarTopic - The grammar topic
 * @param {string} difficulty - Difficulty level
 * @returns {Promise<Object>} - Lesson content with explanation and examples
 */
export const generateGrammarLessonWithCloudAI = async (
  grammarTopic,
  difficulty = "intermediate"
) => {
  if (!isCloudAIConfigured()) {
    throw new Error("Cloud AI not configured");
  }

  const prompt = `Create a comprehensive lesson specifically about ${grammarTopic} at ${difficulty} level. Focus on the unique aspects and rules of ${grammarTopic}. Include:
  1. A detailed explanation of ${grammarTopic} and its importance
  2. 3 practical examples showing different uses of ${grammarTopic}
  3. 2 common mistakes people make with ${grammarTopic}
  4. 2 helpful tips for mastering ${grammarTopic}
  
  Return ONLY valid JSON with this exact structure (no markdown, no extra text):
  {
    "content": "Detailed explanation of ${grammarTopic}",
    "examples": ["Example 1", "Example 2", "Example 3"],
    "commonMistakes": ["Mistake 1", "Mistake 2"],
    "tips": ["Tip 1", "Tip 2"]
  }`;

  try {
    let response;

    switch (CLOUD_AI_CONFIG.provider) {
      case "google":
        response = await generateWithGoogleAI(prompt);
        break;
      case "azure":
        response = await generateWithAzureAI(prompt);
        break;
      case "aws":
        response = await generateWithAWSBedrock(prompt);
        break;
      case "anthropic":
        response = await generateWithAnthropic(prompt);
        break;
      default:
        throw new Error(`Unsupported provider: ${CLOUD_AI_CONFIG.provider}`);
    }

    try {
      // Clean the response - remove markdown code blocks if present
      let cleanResponse = response.trim();
      if (cleanResponse.startsWith("```json")) {
        cleanResponse = cleanResponse
          .replace(/^```json\n/, "")
          .replace(/\n```$/, "");
      } else if (cleanResponse.startsWith("```")) {
        cleanResponse = cleanResponse
          .replace(/^```\n/, "")
          .replace(/\n```$/, "");
      }

      // Try to fix incomplete JSON by finding the last complete brace
      if (cleanResponse.includes("{") && !cleanResponse.endsWith("}")) {
        const lastCompleteBrace = cleanResponse.lastIndexOf("}");
        if (lastCompleteBrace > 0) {
          cleanResponse = cleanResponse.substring(0, lastCompleteBrace + 1);
        }
      }

      const lesson = JSON.parse(cleanResponse);
      console.log("✅ Successfully parsed lesson");
      return lesson;
    } catch (parseError) {
      console.error("❌ Error parsing Cloud AI lesson response:", parseError);
      console.log("Raw lesson response:", response);

      // Try to extract partial JSON as fallback
      try {
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const partialLesson = JSON.parse(jsonMatch[0]);
          console.log("✅ Parsed partial lesson");
          return partialLesson;
        }
      } catch (fallbackError) {
        console.error("❌ Fallback parsing also failed:", fallbackError);
      }

      return null;
    }
  } catch (error) {
    console.error("❌ Error generating lesson with Cloud AI:", error);
    throw error;
  }
};

/**
 * Get available cloud AI providers
 */
export const getAvailableProviders = () => {
  return [
    {
      id: "google",
      name: "Google AI Studio",
      description: "Use Google's Gemini models through AI Studio",
      setupUrl: "https://makersuite.google.com/app/apikey",
    },
    {
      id: "azure",
      name: "Azure OpenAI",
      description: "Use OpenAI models through Azure",
      setupUrl:
        "https://azure.microsoft.com/en-us/products/cognitive-services/openai-service",
    },
    {
      id: "aws",
      name: "AWS Bedrock",
      description: "Use Claude, Llama, and other models",
      setupUrl: "https://aws.amazon.com/bedrock/",
    },
    {
      id: "anthropic",
      name: "Anthropic Claude",
      description: "Direct access to Claude models",
      setupUrl: "https://console.anthropic.com/",
    },
  ];
};

/**
 * Get provider-specific setup instructions
 */
export const getProviderSetupInstructions = (provider) => {
  const instructions = {
    google: {
      title: "Google AI Studio Setup",
      steps: [
        "1. Go to Google AI Studio (makersuite.google.com)",
        "2. Sign in with your Google account",
        "3. Click 'Get API key'",
        "4. Create a new API key or use existing one",
        "5. Copy the API key",
        "6. Paste it in the app configuration",
      ],
      endpointFormat:
        "No endpoint needed - uses default Google AI Studio endpoints",
    },
    azure: {
      title: "Azure OpenAI Setup",
      steps: [
        "1. Create Azure OpenAI resource",
        "2. Deploy a model (GPT-3.5 or GPT-4)",
        "3. Get the API key from Azure portal",
        "4. Note the resource name and deployment name",
        "5. Use the endpoint URL format below",
      ],
      endpointFormat:
        "https://YOUR_RESOURCE.openai.azure.com/openai/deployments/YOUR_DEPLOYMENT/chat/completions?api-version=2023-05-15",
    },
    aws: {
      title: "AWS Bedrock Setup",
      steps: [
        "1. Sign up for AWS Bedrock",
        "2. Request access to Claude models",
        "3. Create IAM user with Bedrock permissions",
        "4. Generate access keys",
        "5. Use AWS credentials for authentication",
      ],
      endpointFormat: "https://bedrock-runtime.us-east-1.amazonaws.com/invoke",
    },
    anthropic: {
      title: "Anthropic Claude Setup",
      steps: [
        "1. Go to Anthropic Console",
        "2. Create an account",
        "3. Generate API key",
        "4. Use the API key directly",
      ],
      endpointFormat: "https://api.anthropic.com/v1/messages",
    },
  };

  return instructions[provider] || null;
};
