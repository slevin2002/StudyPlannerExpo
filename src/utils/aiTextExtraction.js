// AI Text Extraction Utilities
// This file shows how to integrate different AI services for text extraction

// 1. Google Cloud Vision API (for production use)
export const extractTextWithGoogleVision = async (imageUri, apiKey) => {
  try {
    // Convert image to base64
    const base64Image = await convertImageToBase64(imageUri);

    const response = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          requests: [
            {
              image: {
                content: base64Image,
              },
              features: [
                {
                  type: "TEXT_DETECTION",
                },
              ],
            },
          ],
        }),
      }
    );

    const data = await response.json();
    return data.responses[0]?.textAnnotations[0]?.description || "";
  } catch (error) {
    console.error("Google Vision API error:", error);
    return "";
  }
};

// 2. Azure Computer Vision API
export const extractTextWithAzureVision = async (
  imageUri,
  endpoint,
  apiKey
) => {
  try {
    const base64Image = await convertImageToBase64(imageUri);

    const response = await fetch(`${endpoint}/vision/v3.2/read/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/octet-stream",
        "Ocp-Apim-Subscription-Key": apiKey,
      },
      body: base64Image,
    });

    // Azure returns an operation URL, you need to poll for results
    const operationUrl = response.headers.get("Operation-Location");
    return await pollAzureResults(operationUrl, apiKey);
  } catch (error) {
    console.error("Azure Vision API error:", error);
    return "";
  }
};

// 3. AWS Textract (for documents)
export const extractTextWithAWSTextract = async (documentUri, awsConfig) => {
  try {
    // This would require AWS SDK setup
    // Implementation depends on your AWS configuration
    console.log("AWS Textract integration would go here");
    return "";
  } catch (error) {
    console.error("AWS Textract error:", error);
    return "";
  }
};

// Helper function to convert image to base64
const convertImageToBase64 = async (imageUri) => {
  // Implementation depends on your image handling
  // You might need to use expo-file-system to read the file
  return "";
};

// Helper function to poll Azure results
const pollAzureResults = async (operationUrl, apiKey) => {
  // Implementation for polling Azure results
  return "";
};

// 4. Tesseract.js (local OCR - what we're using now)
export const extractTextWithTesseract = async (imageUri) => {
  try {
    const result = await Tesseract.recognize(imageUri, "eng", {
      logger: (m) => console.log(m),
    });
    return result.data.text.trim();
  } catch (error) {
    console.error("Tesseract error:", error);
    return "";
  }
};

// 5. Combined approach - try multiple services
export const extractTextWithFallback = async (imageUri, options = {}) => {
  const { useGoogleVision, useAzure, useTesseract = true } = options;

  // Always try Tesseract first (free, local)
  if (useTesseract) {
    try {
      const tesseractResult = await extractTextWithTesseract(imageUri);
      if (tesseractResult && tesseractResult.length > 10) {
        return tesseractResult;
      }
    } catch (error) {
      console.log("Tesseract failed, trying cloud services...");
    }
  }

  // Try Google Vision if available
  if (useGoogleVision && options.googleApiKey) {
    try {
      const googleResult = await extractTextWithGoogleVision(
        imageUri,
        options.googleApiKey
      );
      if (googleResult && googleResult.length > 10) {
        return googleResult;
      }
    } catch (error) {
      console.log("Google Vision failed...");
    }
  }

  // Try Azure if available
  if (useAzure && options.azureEndpoint && options.azureApiKey) {
    try {
      const azureResult = await extractTextWithAzureVision(
        imageUri,
        options.azureEndpoint,
        options.azureApiKey
      );
      if (azureResult && azureResult.length > 10) {
        return azureResult;
      }
    } catch (error) {
      console.log("Azure Vision failed...");
    }
  }

  return "";
};
