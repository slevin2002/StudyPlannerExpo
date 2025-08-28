// Quick API Configuration Script
// Run this in your React Native app to quickly configure your Google AI Studio API key

import AsyncStorage from "@react-native-async-storage/async-storage";

// Use environment variable for API key
const API_KEY = process.env.GOOGLE_AI_API_KEY;

const quickConfigure = async () => {
  try {
    if (!API_KEY) {
      console.warn("⚠️ GOOGLE_AI_API_KEY environment variable is not set.");
      return false;
    }
    const config = {
      provider: "google",
      apiKey: API_KEY,
      endpoint: null, // Use default Google Cloud endpoint
    };

    await AsyncStorage.setItem("cloud_ai_config", JSON.stringify(config));
    console.log("✅ API key configured successfully!");
    console.log("Provider: Google AI Studio");
    console.log("API Key: " + API_KEY.substring(0, 10) + "...");
    console.log("🔧 Configuration saved to AsyncStorage");

    return true;
  } catch (error) {
    console.error("❌ Failed to configure API key:", error);
    return false;
  }
};

// Export for use in your app
export { quickConfigure };

// Instructions:
// 1. Import this function in your app
// 2. Call quickConfigure() to set up your API key
// 3. Restart the app to load the configuration
// 4. Go to Settings → Cloud AI Settings to test the connection
