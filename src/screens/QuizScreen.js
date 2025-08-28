import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system";
import {
  extractTextFromImageWithChatGPT,
  generateQuestionsFromTextWithChatGPT,
  isOpenAIConfigured,
  setOpenAIAPIKey,
} from "../utils/chatgptAPI";

const { width } = Dimensions.get("window");

const QuizScreen = ({ navigation }) => {
  const [notes, setNotes] = useState([]);
  const [flashcards, setFlashcards] = useState([]);
  const [quizModalVisible, setQuizModalVisible] = useState(false);
  const [quizResultsModalVisible, setQuizResultsModalVisible] = useState(false);
  const [currentQuiz, setCurrentQuiz] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizResults, setQuizResults] = useState(null);
  const [quizSettings, setQuizSettings] = useState({
    source: "notes", // "notes", "flashcards", or "attachments"
    questionCount: 10,
    difficulty: "medium", // "easy", "medium", "hard"
  });
  const [isAPIKeySet, setIsAPIKeySet] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  // Reload data when screen comes into focus
  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", () => {
      loadData();
    });

    return unsubscribe;
  }, [navigation]);

  const loadData = async () => {
    try {
      const [savedNotes, savedFlashcards, savedAPIKey] = await Promise.all([
        AsyncStorage.getItem("notes"),
        AsyncStorage.getItem("flashcards"),
        AsyncStorage.getItem("openai_api_key"),
      ]);

      if (savedNotes) {
        setNotes(JSON.parse(savedNotes));
      }
      if (savedFlashcards) {
        setFlashcards(JSON.parse(savedFlashcards));
      }
      // Check if API key is configured from environment
      if (isOpenAIConfigured()) {
        setIsAPIKeySet(true);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    }
  };

  const generateQuiz = async () => {
    let questions = [];
    let sourceData = [];

    console.log("Generate Quiz - Source:", quizSettings.source);
    console.log("Notes available:", notes.length);
    console.log("Flashcards available:", flashcards.length);

    if (quizSettings.source === "notes") {
      sourceData = notes;
    } else if (quizSettings.source === "flashcards") {
      sourceData = flashcards;
    } else if (quizSettings.source === "attachments") {
      sourceData = notes; // Use notes to get attachments
    }

    console.log("Source data length:", sourceData.length);

    if (sourceData.length === 0) {
      Alert.alert(
        "No Data",
        `No ${quizSettings.source} found. Please create some ${quizSettings.source} first.`
      );
      return;
    }

    // Generate questions from the selected source
    if (quizSettings.source === "notes") {
      questions = generateQuestionsFromNotes(sourceData);
    } else if (quizSettings.source === "flashcards") {
      questions = generateQuestionsFromFlashcards(sourceData);
    } else if (quizSettings.source === "attachments") {
      questions = await generateQuestionsFromAttachments(sourceData);
    }

    if (questions.length === 0) {
      Alert.alert(
        "No Questions",
        "Could not generate enough questions from the available data."
      );
      return;
    }

    // Shuffle and limit questions
    const shuffledQuestions = shuffleArray(questions).slice(
      0,
      Math.min(quizSettings.questionCount, questions.length)
    );

    const quiz = {
      id: Date.now().toString(),
      questions: shuffledQuestions,
      totalQuestions: shuffledQuestions.length,
      source: quizSettings.source,
      difficulty: quizSettings.difficulty,
      createdAt: new Date().toISOString(),
    };

    setCurrentQuiz(quiz);
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setQuizModalVisible(true);
  };

  const generateQuestionsFromNotes = (notesData) => {
    const questions = [];
    console.log("Generating questions from notes:", notesData.length, "notes");

    notesData.forEach((note) => {
      console.log(
        "Processing note:",
        note.title,
        "Content length:",
        note.content?.length,
        "Attachments:",
        note.attachments?.length || 0
      );

      // Generate questions from note content
      if (note.content && note.content.length > 10) {
        // Generate fill-in-the-blank questions
        const sentences = note.content
          .split(/[.!?]+/)
          .filter((s) => s.trim().length > 5);

        console.log("Found sentences:", sentences.length);

        sentences.forEach((sentence) => {
          const words = sentence.trim().split(" ");
          if (words.length > 3) {
            // Create a fill-in-the-blank question
            const randomIndex = Math.floor(Math.random() * words.length);
            const correctAnswer = words[randomIndex];
            const questionText = words
              .map((word, index) => (index === randomIndex ? "_____" : word))
              .join(" ");

            const options = generateOptions(correctAnswer, note.content);

            questions.push({
              id: Date.now() + Math.random(),
              type: "multiple_choice",
              question: `Complete the sentence: "${questionText}"`,
              options: shuffleArray(options),
              correctAnswer: correctAnswer,
              source: note.title,
            });
          }
        });
      } else {
        // If content is too short, create a simple question from the title
        if (note.title && note.title.length > 3) {
          const options = generateOptions(
            note.title,
            note.title + " " + (note.content || "")
          );

          questions.push({
            id: Date.now() + Math.random(),
            type: "multiple_choice",
            question: `What is the title of this note?`,
            options: shuffleArray(options),
            correctAnswer: note.title,
            source: note.title,
          });
        }

        // Also create a question about the category if available
        if (note.category && note.category !== "general") {
          const options = generateOptions(
            note.category,
            note.title + " " + (note.content || "")
          );

          questions.push({
            id: Date.now() + Math.random() + 1,
            type: "multiple_choice",
            question: `What category is this note in?`,
            options: shuffleArray(options),
            correctAnswer: note.category,
            source: note.title,
          });
        }
      }

      // Generate questions from attachments
      if (note.attachments && note.attachments.length > 0) {
        note.attachments.forEach((attachment, index) => {
          const attachmentQuestions = generateQuestionsFromAttachment(
            attachment,
            note.title
          );
          questions.push(...attachmentQuestions);
        });
      }
    });

    console.log("Generated questions:", questions.length);
    return questions;
  };

  const generateQuestionsFromFlashcards = (flashcardsData) => {
    const questions = [];

    flashcardsData.forEach((deck) => {
      deck.cards.forEach((card) => {
        // Create question from flashcard
        const options = generateOptions(
          card.answer,
          deck.cards.map((c) => c.answer).join(" ")
        );

        questions.push({
          id: card.id,
          type: "multiple_choice",
          question: card.question,
          options: shuffleArray(options),
          correctAnswer: card.answer,
          source: deck.title,
        });
      });
    });

    return questions;
  };

  const extractTextFromAttachment = async (attachment) => {
    try {
      console.log("Extracting text from attachment:", attachment.name);
      let extractedText = "";

      // Get file extension to determine type
      const fileExtension = attachment.name.split(".").pop()?.toLowerCase();

      // For text files, read the actual content
      if (fileExtension === "txt" || attachment.mimeType === "text/plain") {
        try {
          const content = await FileSystem.readAsStringAsync(attachment.uri);
          console.log("Text file content length:", content.length);
          return content;
        } catch (error) {
          console.error("Error reading text file:", error);
        }
      }

      // For PDF files, try to extract text (basic implementation)
      if (
        fileExtension === "pdf" ||
        attachment.mimeType === "application/pdf"
      ) {
        try {
          // Try to read as text first (some PDFs might be text-based)
          const content = await FileSystem.readAsStringAsync(attachment.uri);
          if (content.length > 100) {
            console.log("PDF content extracted:", content.length, "characters");
            return content;
          }
        } catch (error) {
          console.log("PDF is not text-based, using filename analysis");
        }
      }

      // For Word documents, try to extract text
      if (
        fileExtension === "docx" ||
        fileExtension === "doc" ||
        attachment.mimeType?.includes("word") ||
        attachment.mimeType?.includes("document")
      ) {
        try {
          // Try to read as text (some docx files might be readable)
          const content = await FileSystem.readAsStringAsync(attachment.uri);
          if (content.length > 100) {
            console.log(
              "Document content extracted:",
              content.length,
              "characters"
            );
            return content;
          }
        } catch (error) {
          console.log("Document is not text-based, using filename analysis");
        }
      }

      // For images, use ChatGPT Vision API if available, otherwise fallback
      if (
        ["jpg", "jpeg", "png", "gif", "bmp", "webp"].includes(fileExtension)
      ) {
        console.log("🔍 ANALYZING IMAGE CONTENT:", attachment.name);

        if (isAPIKeySet) {
          console.log("🤖 Using ChatGPT Vision API for image analysis");
          try {
            extractedText = await extractTextFromImageWithChatGPT(
              attachment.uri,
              attachment.name
            );
            if (extractedText && extractedText.length > 10) {
              console.log("✅ ChatGPT successfully extracted text from image");
              return extractedText;
            }
          } catch (error) {
            console.error(
              "❌ ChatGPT Vision API failed, falling back to filename analysis:",
              error
            );
          }
        } else {
          console.log(
            "⚠️ No OpenAI API key configured, using filename analysis"
          );
        }

        // Fallback to filename analysis
        console.log("📁 Using filename analysis as fallback");
        const fileName = attachment.name
          .replace(/[^a-zA-Z0-9\s]/g, " ")
          .toLowerCase();
        const words = fileName.split(/\s+/).filter((word) => word.length > 2);

        extractedText = words.join(" ") + " image content";
        console.log("🔤 Extracted words from filename:", words);
      }

      // For other document types, try to extract meaningful content from filename
      if (["pdf", "doc", "docx", "rtf"].includes(fileExtension)) {
        const fileName = attachment.name
          .replace(/[^a-zA-Z0-9\s]/g, " ")
          .toLowerCase();
        const words = fileName.split(/\s+/).filter((word) => word.length > 2);
        extractedText += words.join(" ");

        // Add document-specific content based on filename
        if (fileName.includes("report") || fileName.includes("analysis")) {
          extractedText += " report analysis findings conclusions ";
        }
        if (fileName.includes("notes") || fileName.includes("lecture")) {
          extractedText += " notes lecture study material ";
        }
        if (fileName.includes("assignment") || fileName.includes("homework")) {
          extractedText += " assignment homework task problem ";
        }
        if (fileName.includes("research") || fileName.includes("paper")) {
          extractedText += " research paper study investigation ";
        }
        if (fileName.includes("syllabus") || fileName.includes("course")) {
          extractedText += " syllabus course outline curriculum ";
        }
        if (fileName.includes("exam") || fileName.includes("test")) {
          extractedText += " exam test quiz assessment ";
        }
        if (fileName.includes("lab") || fileName.includes("experiment")) {
          extractedText += " lab experiment procedure results ";
        }
        if (fileName.includes("presentation") || fileName.includes("slides")) {
          extractedText += " presentation slides content topics ";
        }
      }

      // Add file metadata for context
      if (attachment.size) {
        const sizeInKB = Math.round(attachment.size / 1024);
        extractedText += ` file size ${sizeInKB} kilobytes `;
      }

      // Add upload date context
      if (attachment.uploadDate) {
        const uploadDate = new Date(attachment.uploadDate);
        const month = uploadDate.toLocaleString("default", { month: "long" });
        extractedText += ` uploaded in ${month} `;
      }

      console.log("🎯 FINAL EXTRACTED TEXT:", extractedText);
      return extractedText;
    } catch (error) {
      console.error("Error extracting text from attachment:", error);
      return "";
    }
  };

  // Add a test function to extract text from all images
  const testImageTextExtraction = async () => {
    console.log("🧪 TESTING IMAGE TEXT EXTRACTION");
    console.log("📊 Total notes:", notes.length);

    for (const note of notes) {
      console.log(`\n📝 Note: "${note.title}"`);
      if (note.attachments && note.attachments.length > 0) {
        console.log(`📎 Attachments: ${note.attachments.length}`);

        for (const attachment of note.attachments) {
          console.log(`\n🖼️  Processing attachment: ${attachment.name}`);
          const extractedText = await extractTextFromAttachment(attachment);
          console.log(`✅ Extracted text: "${extractedText}"`);
        }
      } else {
        console.log("❌ No attachments found");
      }
    }

    Alert.alert(
      "Text Extraction Test Complete",
      "Check the console logs to see the extracted text from all images!"
    );
  };

  // Function to check API key status
  const checkAPIKeyStatus = () => {
    if (isOpenAIConfigured()) {
      Alert.alert(
        "API Key Status",
        "✅ OpenAI API key is configured and ready to use!"
      );
    } else {
      Alert.alert(
        "API Key Status",
        "⚠️ OpenAI API key not found. Please check your .env file."
      );
    }
  };

  const generateQuestionsFromAttachment = async (attachment, noteTitle) => {
    const questions = [];

    try {
      // Extract text content from the attachment
      const attachmentContent = await extractTextFromAttachment(attachment);

      if (attachmentContent && attachmentContent.length > 10) {
        // Generate questions from the actual content
        const sentences = attachmentContent
          .split(/[.!?]+/)
          .filter((s) => s.trim().length > 5);

        console.log(
          `Found ${sentences.length} sentences in attachment content`
        );

        sentences.forEach((sentence) => {
          const words = sentence.trim().split(" ");
          if (words.length > 3) {
            // Create fill-in-the-blank questions from attachment content
            const randomIndex = Math.floor(Math.random() * words.length);
            const correctAnswer = words[randomIndex];
            const questionText = words
              .map((word, index) => (index === randomIndex ? "_____" : word))
              .join(" ");

            const options = generateOptions(correctAnswer, attachmentContent);

            questions.push({
              id: Date.now() + Math.random() + 200,
              type: "multiple_choice",
              question: `From the attachment "${attachment.name}" in "${noteTitle}": Complete the sentence: "${questionText}"`,
              options: shuffleArray(options),
              correctAnswer: correctAnswer,
              source: `${noteTitle} (${attachment.name})`,
            });
          }
        });

        // Generate questions about key terms in the attachment
        const keyWords = attachmentContent
          .split(/\s+/)
          .filter((word) => word.length > 4 && /^[a-zA-Z]+$/.test(word))
          .slice(0, 5); // Take first 5 meaningful words

        keyWords.forEach((word) => {
          const options = generateOptions(word, attachmentContent);

          // Create physics-specific questions based on the actual content
          let questionText = "";
          if (attachmentContent.toLowerCase().includes("gravitation")) {
            questionText = `What is the main topic discussed in the ${attachment.name}?`;
          } else if (attachmentContent.toLowerCase().includes("newton")) {
            questionText = `Who discovered the concept shown in the ${attachment.name}?`;
          } else if (attachmentContent.toLowerCase().includes("apple")) {
            questionText = `What famous story is related to the content in the ${attachment.name}?`;
          } else if (attachmentContent.toLowerCase().includes("motion")) {
            questionText = `What type of motion is discussed in the ${attachment.name}?`;
          } else if (attachmentContent.toLowerCase().includes("force")) {
            questionText = `What type of force is described in the ${attachment.name}?`;
          } else if (attachmentContent.toLowerCase().includes("earth")) {
            questionText = `What celestial body is mentioned in the ${attachment.name}?`;
          } else if (attachmentContent.toLowerCase().includes("kepler")) {
            questionText = `What laws are discussed in the ${attachment.name}?`;
          } else if (attachmentContent.toLowerCase().includes("escape")) {
            questionText = `What velocity concept is explained in the ${attachment.name}?`;
          } else {
            questionText = `What physics concept is illustrated in the ${attachment.name}?`;
          }

          questions.push({
            id: Date.now() + Math.random() + 300,
            type: "multiple_choice",
            question: questionText,
            options: shuffleArray(options),
            correctAnswer: word,
            source: `${noteTitle} (${attachment.name})`,
          });
        });

        // Generate physics-specific questions based on the actual content
        const fileExtension = attachment.name.split(".").pop()?.toLowerCase();
        const fileName = attachment.name.toLowerCase();

        // Generate physics questions based on the actual gravitation content
        if (attachmentContent.toLowerCase().includes("gravitation")) {
          questions.push({
            id: Date.now() + Math.random() + 600,
            type: "multiple_choice",
            question: `What is the main topic of the physics content in the ${attachment.name}?`,
            options: shuffleArray([
              "Gravitation",
              "Electricity",
              "Magnetism",
              "Thermodynamics",
            ]),
            correctAnswer: "Gravitation",
            source: `${noteTitle} (${attachment.name})`,
          });
        }

        if (attachmentContent.toLowerCase().includes("newton")) {
          questions.push({
            id: Date.now() + Math.random() + 700,
            type: "multiple_choice",
            question: `Who is the famous scientist mentioned in the ${attachment.name}?`,
            options: shuffleArray([
              "Isaac Newton",
              "Albert Einstein",
              "Galileo Galilei",
              "Nikola Tesla",
            ]),
            correctAnswer: "Isaac Newton",
            source: `${noteTitle} (${attachment.name})`,
          });
        }

        if (attachmentContent.toLowerCase().includes("apple")) {
          questions.push({
            id: Date.now() + Math.random() + 800,
            type: "multiple_choice",
            question: `What famous story is related to the discovery shown in the ${attachment.name}?`,
            options: shuffleArray([
              "Apple falling from tree",
              "Lightning strike",
              "Telescope observation",
              "Pendulum swing",
            ]),
            correctAnswer: "Apple falling from tree",
            source: `${noteTitle} (${attachment.name})`,
          });
        }

        if (attachmentContent.toLowerCase().includes("kepler")) {
          questions.push({
            id: Date.now() + Math.random() + 900,
            type: "multiple_choice",
            question: `What laws are discussed in the physics content of the ${attachment.name}?`,
            options: shuffleArray([
              "Kepler's Laws",
              "Newton's Laws",
              "Ohm's Law",
              "Boyle's Law",
            ]),
            correctAnswer: "Kepler's Laws",
            source: `${noteTitle} (${attachment.name})`,
          });
        }

        if (attachmentContent.toLowerCase().includes("motion")) {
          questions.push({
            id: Date.now() + Math.random() + 1000,
            type: "multiple_choice",
            question: `What type of motion is discussed in the ${attachment.name}?`,
            options: shuffleArray([
              "Circular Motion",
              "Linear Motion",
              "Oscillatory Motion",
              "Random Motion",
            ]),
            correctAnswer: "Circular Motion",
            source: `${noteTitle} (${attachment.name})`,
          });
        }

        // Document-specific questions
        if (["pdf", "doc", "docx", "txt", "rtf"].includes(fileExtension)) {
          if (fileName.includes("report") || fileName.includes("analysis")) {
            questions.push({
              id: Date.now() + Math.random() + 900,
              type: "multiple_choice",
              question: `What type of document is the attachment "${attachment.name}" in note "${noteTitle}"?`,
              options: shuffleArray([
                "Report",
                "Notes",
                "Assignment",
                "Syllabus",
              ]),
              correctAnswer: "Report",
              source: `${noteTitle} (${attachment.name})`,
            });
          }
          if (fileName.includes("lecture") || fileName.includes("notes")) {
            questions.push({
              id: Date.now() + Math.random() + 1000,
              type: "multiple_choice",
              question: `What type of study material is in the attachment "${attachment.name}" of note "${noteTitle}"?`,
              options: shuffleArray([
                "Lecture Notes",
                "Research Paper",
                "Lab Report",
                "Exam",
              ]),
              correctAnswer: "Lecture Notes",
              source: `${noteTitle} (${attachment.name})`,
            });
          }
          if (
            fileName.includes("assignment") ||
            fileName.includes("homework")
          ) {
            questions.push({
              id: Date.now() + Math.random() + 1100,
              type: "multiple_choice",
              question: `What type of academic work is in the attachment "${attachment.name}" of note "${noteTitle}"?`,
              options: shuffleArray([
                "Assignment",
                "Lecture Notes",
                "Research Paper",
                "Syllabus",
              ]),
              correctAnswer: "Assignment",
              source: `${noteTitle} (${attachment.name})`,
            });
          }
        }

        // Generate questions about content themes
        const contentWords = attachmentContent.toLowerCase();
        if (
          contentWords.includes("experiment") ||
          contentWords.includes("lab")
        ) {
          questions.push({
            id: Date.now() + Math.random() + 1200,
            type: "multiple_choice",
            question: `What type of content is described in the attachment "${attachment.name}" of note "${noteTitle}"?`,
            options: shuffleArray([
              "Laboratory Experiment",
              "Research Paper",
              "Lecture Notes",
              "Assignment",
            ]),
            correctAnswer: "Laboratory Experiment",
            source: `${noteTitle} (${attachment.name})`,
          });
        }
        if (
          contentWords.includes("research") ||
          contentWords.includes("study")
        ) {
          questions.push({
            id: Date.now() + Math.random() + 1300,
            type: "multiple_choice",
            question: `What type of academic content is in the attachment "${attachment.name}" of note "${noteTitle}"?`,
            options: shuffleArray([
              "Research Study",
              "Lecture Notes",
              "Lab Report",
              "Assignment",
            ]),
            correctAnswer: "Research Study",
            source: `${noteTitle} (${attachment.name})`,
          });
        }
      }

      // Generate fill-in-the-blank questions from content
      const contentWords = attachmentContent
        .split(/\s+/)
        .filter((word) => word.length > 3);
      if (contentWords.length > 5) {
        const randomWord =
          contentWords[Math.floor(Math.random() * contentWords.length)];
        const options = generateOptions(randomWord, attachmentContent);

        questions.push({
          id: Date.now() + Math.random() + 1400,
          type: "multiple_choice",
          question: `Complete: The ${
            attachment.name
          } shows _____ related to ${attachmentContent
            .split(" ")
            .slice(0, 3)
            .join(" ")}.`,
          options: shuffleArray(options),
          correctAnswer: randomWord,
          source: `${noteTitle} (${attachment.name})`,
        });
      }
    } catch (error) {
      console.error("Error generating questions from attachment:", error);
    }

    return questions;
  };

  const generateQuestionsFromAttachments = async (notesData) => {
    const questions = [];
    console.log("Generating questions from attachments");

    for (const note of notesData) {
      if (note.attachments && note.attachments.length > 0) {
        for (const attachment of note.attachments) {
          const attachmentQuestions = await generateQuestionsFromAttachment(
            attachment,
            note.title
          );
          questions.push(...attachmentQuestions);
        }
      }
    }

    console.log("Generated attachment questions:", questions.length);
    return questions;
  };

  const generateOptions = (correctAnswer, context) => {
    const options = [correctAnswer];

    // Generate 3 more options based on context
    const words = context.split(/\s+/).filter(
      (word) =>
        word.length > 2 &&
        word.toLowerCase() !== correctAnswer.toLowerCase() &&
        !/[0-9]/.test(word) &&
        !/[^\w]/.test(word) // Only alphanumeric words
    );

    const shuffledWords = shuffleArray(words);
    for (let i = 0; i < 3 && i < shuffledWords.length; i++) {
      if (!options.includes(shuffledWords[i])) {
        options.push(shuffledWords[i]);
      }
    }

    // If we don't have enough options, add some generic ones
    while (options.length < 4) {
      const genericOptions = [
        "True",
        "False",
        "None of the above",
        "All of the above",
        "Maybe",
        "Sometimes",
        "Always",
        "Never",
      ];
      const option = genericOptions[options.length - 1];
      if (!options.includes(option)) {
        options.push(option);
      }
    }

    return options;
  };

  const shuffleArray = (array) => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  const selectAnswer = (answer) => {
    setSelectedAnswers({
      ...selectedAnswers,
      [currentQuestionIndex]: answer,
    });
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < currentQuiz.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      finishQuiz();
    }
  };

  const previousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const finishQuiz = () => {
    const correctAnswers = currentQuiz.questions.filter((question, index) => {
      const selectedAnswer = selectedAnswers[index];
      return selectedAnswer === question.correctAnswer;
    }).length;

    const score = Math.round(
      (correctAnswers / currentQuiz.questions.length) * 100
    );

    const results = {
      totalQuestions: currentQuiz.questions.length,
      correctAnswers,
      score,
      timeTaken: "5 min", // You can add actual time tracking
      completedAt: new Date().toISOString(),
    };

    setQuizResults(results);
    setQuizResultsModalVisible(true);
    setQuizModalVisible(false);
  };

  const closeQuiz = () => {
    setQuizModalVisible(false);
    setCurrentQuiz(null);
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
  };

  const closeResults = () => {
    setQuizResultsModalVisible(false);
    setQuizResults(null);
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case "easy":
        return "#4CAF50";
      case "medium":
        return "#FF9800";
      case "hard":
        return "#f44336";
      default:
        return "#666";
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return "#4CAF50";
    if (score >= 60) return "#FF9800";
    return "#f44336";
  };

  const getScoreMessage = (score) => {
    if (score >= 90) return "Excellent! 🎉";
    if (score >= 80) return "Great job! 👍";
    if (score >= 70) return "Good work! 👏";
    if (score >= 60) return "Not bad! 💪";
    return "Keep studying! 📚";
  };

  const currentQuestion = currentQuiz?.questions[currentQuestionIndex];

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Quiz Generator</Text>
        <Text style={styles.headerSubtitle}>
          Test your knowledge with auto-generated quizzes
        </Text>
      </View>

      {/* Quiz Settings */}
      <ScrollView style={styles.content}>
        <View style={styles.settingsCard}>
          <Text style={styles.settingsTitle}>Quiz Settings</Text>

          {/* Source Selection */}
          <View style={styles.settingGroup}>
            <Text style={styles.settingLabel}>Question Source:</Text>
            <View style={styles.optionButtons}>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  quizSettings.source === "notes" && styles.selectedOption,
                ]}
                onPress={() =>
                  setQuizSettings({ ...quizSettings, source: "notes" })
                }
              >
                <Ionicons
                  name="document-text"
                  size={20}
                  color={quizSettings.source === "notes" ? "white" : "#666"}
                />
                <Text
                  style={[
                    styles.optionButtonText,
                    quizSettings.source === "notes" &&
                      styles.selectedOptionText,
                  ]}
                >
                  Notes ({notes.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  quizSettings.source === "flashcards" && styles.selectedOption,
                ]}
                onPress={() =>
                  setQuizSettings({ ...quizSettings, source: "flashcards" })
                }
              >
                <Ionicons
                  name="card"
                  size={20}
                  color={
                    quizSettings.source === "flashcards" ? "white" : "#666"
                  }
                />
                <Text
                  style={[
                    styles.optionButtonText,
                    quizSettings.source === "flashcards" &&
                      styles.selectedOptionText,
                  ]}
                >
                  Flashcards (
                  {flashcards.reduce(
                    (total, deck) => total + deck.cards.length,
                    0
                  )}
                  )
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  quizSettings.source === "attachments" &&
                    styles.selectedOption,
                ]}
                onPress={() =>
                  setQuizSettings({ ...quizSettings, source: "attachments" })
                }
              >
                <Ionicons
                  name="attach"
                  size={20}
                  color={
                    quizSettings.source === "attachments" ? "white" : "#666"
                  }
                />
                <Text
                  style={[
                    styles.optionButtonText,
                    quizSettings.source === "attachments" &&
                      styles.selectedOptionText,
                  ]}
                >
                  Attachments (
                  {notes.reduce(
                    (total, note) => total + (note.attachments?.length || 0),
                    0
                  )}
                  )
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Question Count */}
          <View style={styles.settingGroup}>
            <Text style={styles.settingLabel}>Number of Questions:</Text>
            <View style={styles.optionButtons}>
              {[5, 10, 15, 20].map((count) => (
                <TouchableOpacity
                  key={count}
                  style={[
                    styles.optionButton,
                    quizSettings.questionCount === count &&
                      styles.selectedOption,
                  ]}
                  onPress={() =>
                    setQuizSettings({ ...quizSettings, questionCount: count })
                  }
                >
                  <Text
                    style={[
                      styles.optionButtonText,
                      quizSettings.questionCount === count &&
                        styles.selectedOptionText,
                    ]}
                  >
                    {count}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Difficulty */}
          <View style={styles.settingGroup}>
            <Text style={styles.settingLabel}>Difficulty:</Text>
            <View style={styles.optionButtons}>
              {["easy", "medium", "hard"].map((difficulty) => (
                <TouchableOpacity
                  key={difficulty}
                  style={[
                    styles.optionButton,
                    quizSettings.difficulty === difficulty &&
                      styles.selectedOption,
                    quizSettings.difficulty === difficulty && {
                      backgroundColor: getDifficultyColor(difficulty),
                    },
                  ]}
                  onPress={() =>
                    setQuizSettings({ ...quizSettings, difficulty })
                  }
                >
                  <Text
                    style={[
                      styles.optionButtonText,
                      quizSettings.difficulty === difficulty &&
                        styles.selectedOptionText,
                    ]}
                  >
                    {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* OpenAI API Key Management */}
        <View style={styles.apiKeyCard}>
          <Text style={styles.apiKeyTitle}>OpenAI API Key</Text>
          <Text style={styles.apiKeySubtitle}>
            {isAPIKeySet
              ? "✅ API key configured - Smart filename analysis will be used for image content"
              : "⚠️ No API key configured - Using basic filename analysis for images"}
          </Text>

          <TouchableOpacity
            style={styles.saveAPIKeyButton}
            onPress={checkAPIKeyStatus}
          >
            <Ionicons name="checkmark-circle" size={20} color="white" />
            <Text style={styles.saveAPIKeyButtonText}>
              Check API Key Status
            </Text>
          </TouchableOpacity>

          <Text style={styles.apiKeyInfo}>
            API key is stored in .env file. Get your API key from{" "}
            <Text
              style={styles.apiKeyLink}
              onPress={() =>
                Alert.alert(
                  "Info",
                  "Visit https://platform.openai.com/api-keys to get your API key"
                )
              }
            >
              OpenAI Platform
            </Text>
          </Text>
        </View>

        {/* Start Quiz Button */}
        <TouchableOpacity style={styles.startQuizButton} onPress={generateQuiz}>
          <Ionicons name="play" size={24} color="white" />
          <Text style={styles.startQuizButtonText}>Start Quiz</Text>
        </TouchableOpacity>

        {/* Test Image Text Extraction Button */}
        <TouchableOpacity
          style={styles.testButton}
          onPress={testImageTextExtraction}
        >
          <Ionicons name="bug" size={20} color="white" />
          <Text style={styles.testButtonText}>Test Image Text Extraction</Text>
        </TouchableOpacity>

        {/* Debug Info */}
        <View style={styles.debugCard}>
          <Text style={styles.debugTitle}>Debug Info:</Text>
          <Text style={styles.debugText}>Notes loaded: {notes.length}</Text>
          <Text style={styles.debugText}>
            Flashcards loaded: {flashcards.length}
          </Text>
          {notes.length > 0 && (
            <>
              <Text style={styles.debugText}>
                First note: "{notes[0].title}" (Content:{" "}
                {notes[0].content?.length || 0} chars)
              </Text>
              <Text style={styles.debugText}>
                Attachments: {notes[0].attachments?.length || 0} files
              </Text>
              {notes[0].attachments?.length > 0 && (
                <Text style={styles.debugText}>
                  First attachment:{" "}
                  {notes[0].attachments[0].name ||
                    notes[0].attachments[0].originalUri?.split("/").pop()}
                </Text>
              )}
            </>
          )}
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <Ionicons name="information-circle" size={24} color="#4CAF50" />
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>How it works:</Text>
            <Text style={styles.infoText}>
              • Questions are generated from your notes, flashcards, and
              attachments
            </Text>
            <Text style={styles.infoText}>
              • Multiple choice format for easy answering
            </Text>
            <Text style={styles.infoText}>
              • Get instant feedback and scores
            </Text>
            <Text style={styles.infoText}>
              • Attachment questions test content from your uploaded files
            </Text>
            <Text style={styles.infoText}>
              • Text files are read directly, PDFs and documents are analyzed
            </Text>
            <Text style={styles.infoText}>
              • Images use smart filename analysis (free tier compatible)
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Quiz Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={quizModalVisible}
        onRequestClose={closeQuiz}
      >
        <View style={styles.quizModalOverlay}>
          <View style={styles.quizModalContent}>
            {/* Quiz Header */}
            <View style={styles.quizHeader}>
              <TouchableOpacity onPress={closeQuiz}>
                <Ionicons name="close" size={24} color="white" />
              </TouchableOpacity>
              <Text style={styles.quizTitle}>Quiz</Text>
              <Text style={styles.quizProgress}>
                {currentQuestionIndex + 1} / {currentQuiz?.questions.length}
              </Text>
            </View>

            {/* Question */}
            <ScrollView style={styles.questionContainer}>
              <Text style={styles.questionText}>
                {currentQuestion?.question}
              </Text>

              {/* Options */}
              <View style={styles.optionsContainer}>
                {currentQuestion?.options.map((option, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.optionItem,
                      selectedAnswers[currentQuestionIndex] === option &&
                        styles.selectedOptionItem,
                    ]}
                    onPress={() => selectAnswer(option)}
                  >
                    <View style={styles.optionRadio}>
                      {selectedAnswers[currentQuestionIndex] === option && (
                        <View style={styles.optionRadioSelected} />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.optionText,
                        selectedAnswers[currentQuestionIndex] === option &&
                          styles.selectedOptionText,
                      ]}
                    >
                      {option}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {/* Navigation */}
            <View style={styles.quizNavigation}>
              <TouchableOpacity
                style={[
                  styles.navButton,
                  currentQuestionIndex === 0 && styles.navButtonDisabled,
                ]}
                onPress={previousQuestion}
                disabled={currentQuestionIndex === 0}
              >
                <Ionicons name="chevron-back" size={20} color="white" />
                <Text style={styles.navButtonText}>Previous</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.navButton} onPress={nextQuestion}>
                <Text style={styles.navButtonText}>
                  {currentQuestionIndex === currentQuiz?.questions.length - 1
                    ? "Finish"
                    : "Next"}
                </Text>
                <Ionicons name="chevron-forward" size={20} color="white" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Results Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={quizResultsModalVisible}
        onRequestClose={closeResults}
      >
        <View style={styles.resultsModalOverlay}>
          <View style={styles.resultsModalContent}>
            <View style={styles.resultsHeader}>
              <Text style={styles.resultsTitle}>Quiz Results</Text>
              <TouchableOpacity onPress={closeResults}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.resultsContent}>
              <View style={styles.scoreContainer}>
                <Text style={styles.scoreText}>{quizResults?.score}%</Text>
                <Text style={styles.scoreMessage}>
                  {getScoreMessage(quizResults?.score)}
                </Text>
              </View>

              <View style={styles.resultsDetails}>
                <View style={styles.resultItem}>
                  <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
                  <Text style={styles.resultText}>
                    Correct: {quizResults?.correctAnswers} /{" "}
                    {quizResults?.totalQuestions}
                  </Text>
                </View>
                <View style={styles.resultItem}>
                  <Ionicons name="time" size={20} color="#666" />
                  <Text style={styles.resultText}>
                    Time: {quizResults?.timeTaken}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.retakeButton}
                onPress={() => {
                  closeResults();
                  generateQuiz();
                }}
              >
                <Ionicons name="refresh" size={20} color="white" />
                <Text style={styles.retakeButtonText}>Take Another Quiz</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    backgroundColor: "white",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#666",
  },
  content: {
    flex: 1,
    padding: 20,
  },
  settingsCard: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  settingsTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 20,
  },
  settingGroup: {
    marginBottom: 20,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: "500",
    color: "#333",
    marginBottom: 10,
  },
  optionButtons: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  optionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#ddd",
    backgroundColor: "#f9f9f9",
  },
  selectedOption: {
    backgroundColor: "#4CAF50",
    borderColor: "#4CAF50",
  },
  optionButtonText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 5,
  },
  selectedOptionText: {
    color: "white",
  },
  startQuizButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4CAF50",
    paddingVertical: 15,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  startQuizButtonText: {
    fontSize: 18,
    color: "white",
    fontWeight: "600",
    marginLeft: 10,
  },
  testButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FF5722",
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  testButtonText: {
    fontSize: 16,
    color: "white",
    fontWeight: "600",
    marginLeft: 10,
  },
  apiKeyCard: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  apiKeyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 10,
  },
  apiKeySubtitle: {
    fontSize: 14,
    color: "#666",
    marginBottom: 15,
    lineHeight: 20,
  },

  saveAPIKeyButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2196F3",
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  saveAPIKeyButtonText: {
    fontSize: 16,
    color: "white",
    fontWeight: "600",
    marginLeft: 8,
  },
  apiKeyInfo: {
    fontSize: 12,
    color: "#666",
    textAlign: "center",
  },
  apiKeyLink: {
    color: "#2196F3",
    textDecorationLine: "underline",
  },
  infoCard: {
    flexDirection: "row",
    backgroundColor: "white",
    borderRadius: 12,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  infoContent: {
    flex: 1,
    marginLeft: 15,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 10,
  },
  infoText: {
    fontSize: 14,
    color: "#666",
    marginBottom: 5,
  },
  debugCard: {
    backgroundColor: "#f0f0f0",
    borderRadius: 12,
    padding: 15,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  debugTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 10,
  },
  debugText: {
    fontSize: 12,
    color: "#666",
    marginBottom: 3,
  },
  quizModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.9)",
  },
  quizModalContent: {
    flex: 1,
    padding: 20,
  },
  quizHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 50,
    marginBottom: 30,
  },
  quizTitle: {
    fontSize: 18,
    color: "white",
    fontWeight: "600",
  },
  quizProgress: {
    fontSize: 14,
    color: "#ccc",
  },
  questionContainer: {
    flex: 1,
  },
  questionText: {
    fontSize: 18,
    color: "white",
    lineHeight: 26,
    marginBottom: 30,
    textAlign: "center",
  },
  optionsContainer: {
    marginBottom: 30,
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  selectedOptionItem: {
    backgroundColor: "#4CAF50",
  },
  optionRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "white",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 15,
  },
  optionRadioSelected: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "white",
  },
  optionText: {
    fontSize: 16,
    color: "white",
    flex: 1,
  },
  selectedOptionText: {
    fontWeight: "600",
  },
  quizNavigation: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 30,
  },
  navButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#4CAF50",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
  },
  navButtonDisabled: {
    backgroundColor: "#ccc",
  },
  navButtonText: {
    fontSize: 16,
    color: "white",
    fontWeight: "500",
    marginHorizontal: 8,
  },
  resultsModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  resultsModalContent: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 30,
    width: width - 40,
    maxHeight: "80%",
  },
  resultsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 30,
  },
  resultsTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
  },
  resultsContent: {
    alignItems: "center",
  },
  scoreContainer: {
    alignItems: "center",
    marginBottom: 30,
  },
  scoreText: {
    fontSize: 48,
    fontWeight: "bold",
    color: "#4CAF50",
    marginBottom: 10,
  },
  scoreMessage: {
    fontSize: 18,
    color: "#666",
    textAlign: "center",
  },
  resultsDetails: {
    width: "100%",
    marginBottom: 30,
  },
  resultItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },
  resultText: {
    fontSize: 16,
    color: "#333",
    marginLeft: 10,
  },
  retakeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4CAF50",
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 25,
    width: "100%",
  },
  retakeButtonText: {
    fontSize: 16,
    color: "white",
    fontWeight: "600",
    marginLeft: 10,
  },
});

export default QuizScreen;
