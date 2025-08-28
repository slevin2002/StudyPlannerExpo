import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  Dimensions,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import {
  generateGrammarQuestionsWithCloudAI,
  generateGrammarLessonWithCloudAI,
  isCloudAIConfigured,
  loadCloudAIConfig,
} from "../utils/cloudAI";

const { width, height } = Dimensions.get("window");

const EnglishGrammarScreen = ({ navigation }) => {
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [lessonModalVisible, setLessonModalVisible] = useState(false);
  const [exerciseModalVisible, setExerciseModalVisible] = useState(false);
  const [currentExercise, setCurrentExercise] = useState(null);
  const [userAnswers, setUserAnswers] = useState({});
  const [exerciseResults, setExerciseResults] = useState(null);
  const [progress, setProgress] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [aiGeneratedQuestions, setAiGeneratedQuestions] = useState({});
  const [aiGeneratedLessons, setAiGeneratedLessons] = useState({});
  const [questionHistory, setQuestionHistory] = useState({});
  const [difficulty, setDifficulty] = useState("intermediate");
  const [showDifficultySelector, setShowDifficultySelector] = useState(false);

  const grammarCategories = [
    {
      id: "parts-of-speech",
      title: "Parts of Speech",
      icon: "book-outline",
      color: "#4CAF50",
      description: "Learn about nouns, verbs, adjectives, and more",
      lessons: [
        {
          id: "nouns",
          title: "Nouns",
          content:
            "Nouns are words that name people, places, things, or ideas. They can be common (cat, city) or proper (John, London).",
          examples: [
            "Common nouns: dog, book, city",
            "Proper nouns: Rover, Harry Potter, Paris",
          ],
          exercises: [
            {
              question: "Which word is a proper noun?",
              options: ["dog", "London", "book", "car"],
              correctAnswer: "London",
              explanation:
                "London is a proper noun because it's the name of a specific city.",
            },
            {
              question:
                "Identify the common noun in: 'The cat sat on the mat.'",
              options: ["The", "cat", "sat", "mat"],
              correctAnswer: "cat",
              explanation:
                "Cat is a common noun as it refers to any cat, not a specific one.",
            },
          ],
        },
        {
          id: "verbs",
          title: "Verbs",
          content:
            "Verbs are action words that show what someone or something is doing. They can also show a state of being.",
          examples: [
            "Action verbs: run, jump, write",
            "Being verbs: is, are, was, were",
          ],
          exercises: [
            {
              question: "Which word is a verb in: 'She runs quickly.'",
              options: ["She", "runs", "quickly", "None"],
              correctAnswer: "runs",
              explanation:
                "Runs is a verb because it shows the action being performed.",
            },
          ],
        },
        {
          id: "adjectives",
          title: "Adjectives",
          content:
            "Adjectives describe or modify nouns and pronouns. They tell us more about people, places, things, or ideas.",
          examples: [
            "Descriptive: beautiful, tall, smart",
            "Quantitative: many, few, several",
          ],
          exercises: [
            {
              question: "Find the adjective in: 'The red car is fast.'",
              options: ["The", "red", "car", "fast"],
              correctAnswer: "red",
              explanation: "Red is an adjective because it describes the car.",
            },
          ],
        },
      ],
    },
    {
      id: "tenses",
      title: "Verb Tenses",
      icon: "time-outline",
      color: "#2196F3",
      description: "Master past, present, and future tenses",
      lessons: [
        {
          id: "present-simple",
          title: "Present Simple",
          content:
            "The present simple tense is used for habits, general truths, and scheduled events.",
          examples: [
            "Habits: I play tennis every Sunday",
            "General truths: The sun rises in the east",
          ],
          exercises: [
            {
              question: "Which sentence uses present simple correctly?",
              options: [
                "I am going to school",
                "I go to school every day",
                "I went to school",
                "I will go to school",
              ],
              correctAnswer: "I go to school every day",
              explanation:
                "This shows a regular habit, which is the main use of present simple.",
            },
          ],
        },
        {
          id: "past-simple",
          title: "Past Simple",
          content:
            "The past simple tense is used for completed actions in the past.",
          examples: [
            "Regular verbs: walked, played, studied",
            "Irregular verbs: went, saw, ate",
          ],
          exercises: [
            {
              question:
                "Choose the correct past simple form: 'Yesterday, I _____ to the store.'",
              options: ["go", "went", "gone", "going"],
              correctAnswer: "went",
              explanation:
                "Went is the past simple form of the irregular verb 'go'.",
            },
          ],
        },
      ],
    },
    {
      id: "sentence-structure",
      title: "Sentence Structure",
      icon: "construct-outline",
      color: "#FF9800",
      description: "Learn about subjects, predicates, and sentence types",
      lessons: [
        {
          id: "subject-predicate",
          title: "Subject and Predicate",
          content:
            "Every sentence has two main parts: the subject (who or what) and the predicate (what happens).",
          examples: [
            "Subject: The cat | Predicate: sat on the mat",
            "Subject: She | Predicate: loves reading",
          ],
          exercises: [
            {
              question: "Identify the subject in: 'The students study hard.'",
              options: ["The", "students", "study", "hard"],
              correctAnswer: "students",
              explanation:
                "Students is the subject because it tells us who is performing the action.",
            },
          ],
        },
        {
          id: "sentence-types",
          title: "Types of Sentences",
          content:
            "There are four types of sentences: declarative, interrogative, imperative, and exclamatory.",
          examples: [
            "Declarative: The sky is blue.",
            "Interrogative: Is the sky blue?",
            "Imperative: Look at the sky.",
            "Exclamatory: What a beautiful sky!",
          ],
          exercises: [
            {
              question: "What type of sentence is: 'What time is it?'",
              options: [
                "Declarative",
                "Interrogative",
                "Imperative",
                "Exclamatory",
              ],
              correctAnswer: "Interrogative",
              explanation:
                "This sentence asks a question, making it interrogative.",
            },
          ],
        },
      ],
    },
    {
      id: "punctuation",
      title: "Punctuation",
      icon: "text-outline",
      color: "#9C27B0",
      description: "Master commas, periods, and other punctuation marks",
      lessons: [
        {
          id: "commas",
          title: "Commas",
          content:
            "Commas are used to separate items in a list, set off introductory phrases, and separate clauses.",
          examples: [
            "List: apples, oranges, and bananas",
            "Introductory: However, I disagree",
          ],
          exercises: [
            {
              question:
                "Where should the comma go: 'After dinner we went for a walk.'",
              options: [
                "After dinner, we went",
                "After, dinner we went",
                "After dinner we, went",
                "No comma needed",
              ],
              correctAnswer: "After dinner, we went",
              explanation:
                "A comma is needed after the introductory phrase 'After dinner'.",
            },
          ],
        },
        {
          id: "apostrophes",
          title: "Apostrophes",
          content:
            "Apostrophes are used for contractions and to show possession.",
          examples: [
            "Contractions: don't, can't, it's",
            "Possession: John's book, the cat's tail",
          ],
          exercises: [
            {
              question:
                "Which is correct: 'The dogs bone' or 'The dog's bone'?",
              options: [
                "The dogs bone",
                "The dog's bone",
                "Both are correct",
                "Neither is correct",
              ],
              correctAnswer: "The dog's bone",
              explanation:
                "The apostrophe shows that the bone belongs to the dog.",
            },
          ],
        },
      ],
    },
  ];

  useEffect(() => {
    loadProgress();
    loadCloudAIConfig();
    loadQuestionHistory();
  }, []);

  const loadProgress = async () => {
    try {
      const savedProgress = await AsyncStorage.getItem("grammar_progress");
      if (savedProgress) {
        setProgress(JSON.parse(savedProgress));
      }
    } catch (error) {
      console.error("Error loading progress:", error);
    }
  };

  const loadQuestionHistory = async () => {
    try {
      const savedHistory = await AsyncStorage.getItem("question_history");
      if (savedHistory) {
        setQuestionHistory(JSON.parse(savedHistory));
      }
    } catch (error) {
      console.error("Error loading question history:", error);
    }
  };

  const saveQuestionHistory = async (lessonId, questions) => {
    try {
      const newHistory = {
        ...questionHistory,
        [lessonId]: questions.map((q) => q.question.toLowerCase().trim()),
      };
      await AsyncStorage.setItem(
        "question_history",
        JSON.stringify(newHistory)
      );
      setQuestionHistory(newHistory);
    } catch (error) {
      console.error("Error saving question history:", error);
    }
  };

  const clearQuestionHistory = async (lessonId) => {
    try {
      const newHistory = { ...questionHistory };
      delete newHistory[lessonId];
      await AsyncStorage.setItem(
        "question_history",
        JSON.stringify(newHistory)
      );
      setQuestionHistory(newHistory);

      // Also clear AI generated questions for this lesson
      const newAiQuestions = { ...aiGeneratedQuestions };
      delete newAiQuestions[lessonId];
      setAiGeneratedQuestions(newAiQuestions);

      Alert.alert(
        "History Cleared",
        `Question history for ${lessonId} has been cleared. You can now generate new questions.`,
        [{ text: "OK" }]
      );
    } catch (error) {
      console.error("Error clearing question history:", error);
    }
  };

  const saveProgress = async (lessonId, completed) => {
    try {
      const newProgress = {
        ...progress,
        [lessonId]: { completed, completedAt: new Date().toISOString() },
      };
      await AsyncStorage.setItem(
        "grammar_progress",
        JSON.stringify(newProgress)
      );
      setProgress(newProgress);
    } catch (error) {
      console.error("Error saving progress:", error);
    }
  };

  const openLesson = (lesson) => {
    setSelectedLesson(lesson);
    setLessonModalVisible(true);
  };

  const startExercise = (lesson) => {
    setCurrentExercise(lesson);
    setUserAnswers({});
    setExerciseResults(null);
    setExerciseModalVisible(true);
  };

  const selectAnswer = (questionIndex, answer) => {
    setUserAnswers({
      ...userAnswers,
      [questionIndex]: answer,
    });
  };

  const submitExercise = () => {
    if (!currentExercise) return;

    const exercises = getCurrentExercises(currentExercise);
    if (exercises.length === 0) return;

    const correctAnswers = exercises.filter((exercise, index) => {
      return userAnswers[index] === exercise.correctAnswer;
    }).length;

    const score = Math.round((correctAnswers / exercises.length) * 100);

    setExerciseResults({
      totalQuestions: exercises.length,
      correctAnswers,
      score,
      completedAt: new Date().toISOString(),
    });

    // Save progress
    saveProgress(currentExercise.id, true);
  };

  const getProgressForCategory = (categoryId) => {
    const category = grammarCategories.find((cat) => cat.id === categoryId);
    if (!category) return 0;

    const completedLessons = category.lessons.filter(
      (lesson) => progress[lesson.id]?.completed
    ).length;

    return Math.round((completedLessons / category.lessons.length) * 100);
  };

  const getScoreMessage = (score) => {
    if (score >= 90) return "Excellent! 🎉";
    if (score >= 80) return "Great job! 👍";
    if (score >= 70) return "Good work! 👏";
    if (score >= 60) return "Not bad! 💪";
    return "Keep practicing! 📚";
  };

  const generateQuestionsWithAI = async (lesson) => {
    if (!lesson) {
      Alert.alert("Error", "No lesson selected for AI generation.");
      return;
    }

    if (!isCloudAIConfigured()) {
      Alert.alert(
        "Cloud AI Not Configured",
        "Please configure a Cloud AI provider in the settings to use AI-generated questions.",
        [
          { text: "Cancel" },
          {
            text: "Configure Now",
            onPress: () => navigation.navigate("CloudAIConfig"),
          },
        ]
      );
      return;
    }

    setIsLoading(true);
    try {
      const questions = await generateGrammarQuestionsWithCloudAI(
        lesson.title,
        difficulty,
        5
      );

      if (questions && questions.length > 0) {
        // Filter out duplicate questions based on history
        const existingQuestions = questionHistory[lesson.id] || [];
        const uniqueQuestions = questions.filter((question) => {
          const questionText = question.question.toLowerCase().trim();
          return !existingQuestions.includes(questionText);
        });

        if (uniqueQuestions.length === 0) {
          Alert.alert(
            "No New Questions",
            `All questions for ${lesson.title} have already been generated. Try changing the difficulty level or topic.`,
            [{ text: "OK" }]
          );
          return;
        }

        // Save new questions to history
        await saveQuestionHistory(lesson.id, uniqueQuestions);

        setAiGeneratedQuestions({
          ...aiGeneratedQuestions,
          [lesson.id]: uniqueQuestions,
        });

        // Automatically open the exercise modal with AI questions
        setCurrentExercise(lesson);
        setUserAnswers({});
        setExerciseResults(null);
        setExerciseModalVisible(true);

        Alert.alert(
          "AI Questions Generated!",
          `${uniqueQuestions.length} new unique questions have been generated for ${lesson.title}.`,
          [{ text: "OK" }]
        );
      } else {
        Alert.alert(
          "Generation Failed",
          "Failed to generate questions. Please try again.",
          [{ text: "OK" }]
        );
      }
    } catch (error) {
      console.error("Error generating questions:", error);

      let errorMessage =
        "Failed to generate questions. Please check your internet connection and try again.";

      if (error.message && error.message.includes("429")) {
        errorMessage =
          "Cloud AI API quota exceeded. Please check your billing or try again later.";
      } else if (error.message && error.message.includes("401")) {
        errorMessage =
          "Invalid API key. Please check your Cloud AI configuration.";
      } else if (error.message && error.message.includes("403")) {
        errorMessage = "Access denied. Please check your Cloud AI permissions.";
      }

      Alert.alert("Error", errorMessage, [{ text: "OK" }]);
    } finally {
      setIsLoading(false);
    }
  };

  const generateLessonWithAI = async (lesson) => {
    if (!lesson) {
      Alert.alert("Error", "No lesson selected for AI generation.");
      return;
    }

    if (!isCloudAIConfigured()) {
      Alert.alert(
        "Cloud AI Not Configured",
        "Please configure a Cloud AI provider in the settings to use AI-generated lessons.",
        [
          { text: "Cancel" },
          {
            text: "Configure Now",
            onPress: () => navigation.navigate("CloudAIConfig"),
          },
        ]
      );
      return;
    }

    setIsLoading(true);
    try {
      const aiLesson = await generateGrammarLessonWithCloudAI(
        lesson.title,
        difficulty
      );

      if (aiLesson) {
        setAiGeneratedLessons({
          ...aiGeneratedLessons,
          [lesson.id]: aiLesson,
        });

        // Automatically open the lesson modal with AI content
        setSelectedLesson(lesson);
        setLessonModalVisible(true);

        Alert.alert(
          "AI Lesson Generated!",
          `Enhanced lesson content has been generated for ${lesson.title}.`,
          [{ text: "OK" }]
        );
      } else {
        Alert.alert(
          "Generation Failed",
          "Failed to generate lesson content. Please try again.",
          [{ text: "OK" }]
        );
      }
    } catch (error) {
      console.error("Error generating lesson:", error);

      let errorMessage =
        "Failed to generate lesson content. Please check your internet connection and try again.";

      if (error.message && error.message.includes("429")) {
        errorMessage =
          "Cloud AI API quota exceeded. Please check your billing or try again later.";
      } else if (error.message && error.message.includes("401")) {
        errorMessage =
          "Invalid API key. Please check your Cloud AI configuration.";
      } else if (error.message && error.message.includes("403")) {
        errorMessage = "Access denied. Please check your Cloud AI permissions.";
      }

      Alert.alert("Error", errorMessage, [{ text: "OK" }]);
    } finally {
      setIsLoading(false);
    }
  };

  const getCurrentLessonContent = (lesson) => {
    if (!lesson) {
      return {
        content: "",
        examples: [],
      };
    }

    const aiLesson = aiGeneratedLessons[lesson.id];
    if (aiLesson) {
      return {
        content: aiLesson.content,
        examples: aiLesson.examples,
        commonMistakes: aiLesson.commonMistakes,
        tips: aiLesson.tips,
      };
    }
    return {
      content: lesson.content,
      examples: lesson.examples,
    };
  };

  const getCurrentExercises = (lesson) => {
    if (!lesson) {
      return [];
    }

    const aiQuestions = aiGeneratedQuestions[lesson.id];
    if (aiQuestions && aiQuestions.length > 0) {
      return aiQuestions;
    }
    return lesson.exercises || [];
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>English Grammar</Text>
        <Text style={styles.headerSubtitle}>
          Master grammar rules and improve your English
        </Text>

        {/* Difficulty and AI Controls */}
        <View style={styles.headerControls}>
          <TouchableOpacity
            style={styles.difficultyButton}
            onPress={() => setShowDifficultySelector(true)}
          >
            <Ionicons name="settings-outline" size={16} color="#666" />
            <Text style={styles.difficultyText}>
              Difficulty:{" "}
              {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
            </Text>
          </TouchableOpacity>

          {isCloudAIConfigured() && (
            <View style={styles.aiStatus}>
              <Ionicons name="cloud" size={16} color="#4CAF50" />
              <Text style={styles.aiStatusText}>Cloud AI Ready</Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.helpButton}
            onPress={() => {
              Alert.alert(
                "Cloud AI Help",
                "If you encounter API quota errors:\n\n1. Check your Cloud AI provider billing\n2. Add payment method if needed\n3. Wait for quota reset (usually monthly)\n4. Consider upgrading your plan\n\nFor free tier users, you get limited API calls per month.",
                [
                  { text: "OK" },
                  {
                    text: "Configure Cloud AI",
                    onPress: () => navigation.navigate("CloudAIConfig"),
                  },
                ]
              );
            }}
          >
            <Ionicons name="help-circle-outline" size={16} color="#666" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Categories */}
      <ScrollView style={styles.content}>
        {grammarCategories.map((category) => (
          <View key={category.id} style={styles.categoryCard}>
            <View style={styles.categoryHeader}>
              <View
                style={[
                  styles.categoryIcon,
                  { backgroundColor: category.color },
                ]}
              >
                <Ionicons name={category.icon} size={24} color="white" />
              </View>
              <View style={styles.categoryInfo}>
                <Text style={styles.categoryTitle}>{category.title}</Text>
                <Text style={styles.categoryDescription}>
                  {category.description}
                </Text>
                <View style={styles.progressContainer}>
                  <View style={styles.progressBar}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${getProgressForCategory(category.id)}%`,
                          backgroundColor: category.color,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.progressText}>
                    {getProgressForCategory(category.id)}% Complete
                  </Text>
                </View>
              </View>
            </View>

            {/* Lessons */}
            <View style={styles.lessonsContainer}>
              {category.lessons.map((lesson) => (
                <View key={lesson.id} style={styles.lessonItem}>
                  <View style={styles.lessonInfo}>
                    <Text style={styles.lessonTitle}>{lesson.title}</Text>
                    <View style={styles.lessonActions}>
                      {progress[lesson.id]?.completed && (
                        <View style={styles.completedBadge}>
                          <Ionicons
                            name="checkmark-circle"
                            size={16}
                            color="#4CAF50"
                          />
                          <Text style={styles.completedText}>Completed</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <View style={styles.lessonButtons}>
                    <TouchableOpacity
                      style={[styles.lessonButton, styles.learnButton]}
                      onPress={() => openLesson(lesson)}
                    >
                      <Ionicons name="book" size={16} color="white" />
                      <Text style={styles.lessonButtonText}>Learn</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.lessonButton, styles.practiceButton]}
                      onPress={() => startExercise(lesson)}
                    >
                      <Ionicons name="fitness" size={16} color="white" />
                      <Text style={styles.lessonButtonText}>Practice</Text>
                    </TouchableOpacity>
                  </View>

                  {/* AI Generation Buttons */}
                  {isCloudAIConfigured() && (
                    <View style={styles.aiButtons}>
                      <TouchableOpacity
                        style={[styles.aiButton, styles.aiLessonButton]}
                        onPress={() => generateLessonWithAI(lesson)}
                        disabled={isLoading}
                      >
                        <Ionicons name="cloud" size={14} color="#9C27B0" />
                        <Text style={styles.aiButtonText}>Cloud AI Lesson</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.aiButton, styles.aiQuestionsButton]}
                        onPress={() => generateQuestionsWithAI(lesson)}
                        disabled={isLoading}
                      >
                        <Ionicons name="bulb" size={14} color="#FF9800" />
                        <Text style={styles.aiButtonText}>
                          Cloud AI Questions
                        </Text>
                      </TouchableOpacity>
                      {questionHistory[lesson.id] &&
                        questionHistory[lesson.id].length > 0 && (
                          <TouchableOpacity
                            style={[styles.aiButton, styles.clearHistoryButton]}
                            onPress={() => clearQuestionHistory(lesson.id)}
                          >
                            <Ionicons
                              name="refresh"
                              size={14}
                              color="#D32F2F"
                            />
                            <Text style={styles.aiButtonText}>
                              Clear History
                            </Text>
                          </TouchableOpacity>
                        )}
                    </View>
                  )}
                </View>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Lesson Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={lessonModalVisible}
        onRequestClose={() => setLessonModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleContainer}>
                <Text style={styles.modalTitle}>
                  {selectedLesson?.title || "Lesson"}
                </Text>
                {aiGeneratedLessons[selectedLesson?.id] && (
                  <View style={styles.aiIndicator}>
                    <Ionicons name="cloud" size={16} color="#9C27B0" />
                    <Text style={styles.aiIndicatorText}>AI Enhanced</Text>
                  </View>
                )}
              </View>
              <TouchableOpacity onPress={() => setLessonModalVisible(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.lessonContent}>
              {(() => {
                const lessonContent = getCurrentLessonContent(selectedLesson);
                return (
                  <>
                    <Text style={styles.lessonContentText}>
                      {lessonContent.content}
                    </Text>

                    {lessonContent.examples &&
                      lessonContent.examples.length > 0 && (
                        <>
                          <Text style={styles.examplesTitle}>Examples:</Text>
                          {lessonContent.examples.map((example, index) => (
                            <Text key={index} style={styles.exampleText}>
                              • {example}
                            </Text>
                          ))}
                        </>
                      )}

                    {lessonContent.commonMistakes &&
                      lessonContent.commonMistakes.length > 0 && (
                        <>
                          <Text style={styles.examplesTitle}>
                            Common Mistakes:
                          </Text>
                          {lessonContent.commonMistakes.map(
                            (mistake, index) => (
                              <Text key={index} style={styles.mistakeText}>
                                ❌ {mistake}
                              </Text>
                            )
                          )}
                        </>
                      )}

                    {lessonContent.tips && lessonContent.tips.length > 0 && (
                      <>
                        <Text style={styles.examplesTitle}>Tips:</Text>
                        {lessonContent.tips.map((tip, index) => (
                          <Text key={index} style={styles.tipText}>
                            💡 {tip}
                          </Text>
                        ))}
                      </>
                    )}
                  </>
                );
              })()}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.practiceButton}
                onPress={() => {
                  setLessonModalVisible(false);
                  startExercise(selectedLesson);
                }}
              >
                <Ionicons name="fitness" size={20} color="white" />
                <Text style={styles.practiceButtonText}>Practice Now</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Exercise Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={exerciseModalVisible}
        onRequestClose={() => setExerciseModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleContainer}>
                <Text style={styles.modalTitle}>
                  {exerciseResults
                    ? "Results"
                    : `${currentExercise?.title || "Exercise"} - Practice`}
                </Text>
                {!exerciseResults &&
                  aiGeneratedQuestions[currentExercise?.id] && (
                    <View style={styles.aiIndicator}>
                      <Ionicons name="bulb" size={16} color="#FF9800" />
                      <Text
                        style={[styles.aiIndicatorText, { color: "#FF9800" }]}
                      >
                        AI Questions
                      </Text>
                    </View>
                  )}
              </View>
              <TouchableOpacity onPress={() => setExerciseModalVisible(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            {!exerciseResults ? (
              <ScrollView style={styles.exerciseContent}>
                {getCurrentExercises(currentExercise)?.map(
                  (exercise, index) => (
                    <View key={index} style={styles.exerciseItem}>
                      <Text style={styles.exerciseQuestion}>
                        {index + 1}. {exercise.question}
                      </Text>
                      <View style={styles.optionsContainer}>
                        {exercise.options?.map((option, optionIndex) => (
                          <TouchableOpacity
                            key={optionIndex}
                            style={[
                              styles.optionItem,
                              userAnswers[index] === option &&
                                styles.selectedOption,
                            ]}
                            onPress={() => selectAnswer(index, option)}
                          >
                            <View style={styles.optionRadio}>
                              {userAnswers[index] === option && (
                                <View style={styles.optionRadioSelected} />
                              )}
                            </View>
                            <Text style={styles.optionText}>{option}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  )
                )}
              </ScrollView>
            ) : (
              <View style={styles.resultsContent}>
                <View style={styles.scoreContainer}>
                  <Text style={styles.scoreText}>{exerciseResults.score}%</Text>
                  <Text style={styles.scoreMessage}>
                    {getScoreMessage(exerciseResults.score)}
                  </Text>
                </View>

                <View style={styles.resultsDetails}>
                  <View style={styles.resultItem}>
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color="#4CAF50"
                    />
                    <Text style={styles.resultText}>
                      Correct: {exerciseResults.correctAnswers} /{" "}
                      {exerciseResults.totalQuestions}
                    </Text>
                  </View>
                </View>

                <ScrollView style={styles.explanationsContainer}>
                  <Text style={styles.explanationsTitle}>Explanations:</Text>
                  {getCurrentExercises(currentExercise)?.map(
                    (exercise, index) => (
                      <View key={index} style={styles.explanationItem}>
                        <Text style={styles.explanationQuestion}>
                          {index + 1}. {exercise.question}
                        </Text>
                        <Text style={styles.explanationAnswer}>
                          Answer: {exercise.correctAnswer}
                        </Text>
                        <Text style={styles.explanationText}>
                          {exercise.explanation}
                        </Text>
                      </View>
                    )
                  )}
                </ScrollView>
              </View>
            )}

            <View style={styles.modalFooter}>
              {!exerciseResults ? (
                <TouchableOpacity
                  style={styles.submitButton}
                  onPress={submitExercise}
                >
                  <Ionicons name="checkmark" size={20} color="white" />
                  <Text style={styles.submitButtonText}>Submit Answers</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.retakeButton}
                  onPress={() => {
                    setExerciseResults(null);
                    setUserAnswers({});
                  }}
                >
                  <Ionicons name="refresh" size={20} color="white" />
                  <Text style={styles.retakeButtonText}>Try Again</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Difficulty Selector Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showDifficultySelector}
        onRequestClose={() => setShowDifficultySelector(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Difficulty</Text>
              <TouchableOpacity
                onPress={() => setShowDifficultySelector(false)}
              >
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.difficultyOptions}>
              {["beginner", "intermediate", "advanced"].map((level) => (
                <TouchableOpacity
                  key={level}
                  style={[
                    styles.difficultyOption,
                    difficulty === level && styles.selectedDifficulty,
                  ]}
                  onPress={() => {
                    setDifficulty(level);
                    setShowDifficultySelector(false);
                  }}
                >
                  <Text
                    style={[
                      styles.difficultyOptionText,
                      difficulty === level && styles.selectedDifficultyText,
                    ]}
                  >
                    {level.charAt(0).toUpperCase() + level.slice(1)}
                  </Text>
                  {difficulty === level && (
                    <Ionicons name="checkmark" size={20} color="white" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* Loading Overlay */}
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingContent}>
            <ActivityIndicator size="large" color="#4CAF50" />
            <Text style={styles.loadingText}>Generating with AI...</Text>
          </View>
        </View>
      )}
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
  categoryCard: {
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
  categoryHeader: {
    flexDirection: "row",
    marginBottom: 20,
  },
  categoryIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 15,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 5,
  },
  categoryDescription: {
    fontSize: 14,
    color: "#666",
    marginBottom: 10,
  },
  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: "#eee",
    borderRadius: 3,
    marginRight: 10,
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    color: "#666",
  },
  lessonsContainer: {
    gap: 15,
  },
  lessonItem: {
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 8,
    padding: 15,
  },
  lessonInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  lessonTitle: {
    fontSize: 16,
    fontWeight: "500",
    color: "#333",
  },
  lessonActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  completedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E8",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  completedText: {
    fontSize: 12,
    color: "#4CAF50",
    marginLeft: 4,
  },
  lessonButtons: {
    flexDirection: "row",
    gap: 10,
  },
  lessonButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    flex: 1,
    justifyContent: "center",
  },
  learnButton: {
    backgroundColor: "#2196F3",
  },
  practiceButton: {
    backgroundColor: "#4CAF50",
  },
  lessonButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 20,
    width: width - 40,
    maxHeight: height - 100,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  modalTitleContainer: {
    flex: 1,
  },
  aiIndicator: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3E5F5",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 5,
  },
  aiIndicatorText: {
    fontSize: 12,
    color: "#9C27B0",
    marginLeft: 4,
    fontWeight: "500",
  },
  lessonContent: {
    padding: 20,
    maxHeight: height - 200,
  },
  lessonContentText: {
    fontSize: 16,
    color: "#333",
    lineHeight: 24,
    marginBottom: 20,
  },
  examplesTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 10,
  },
  exampleText: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
    lineHeight: 20,
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  exerciseContent: {
    padding: 20,
    maxHeight: height - 200,
  },
  exerciseItem: {
    marginBottom: 25,
  },
  exerciseQuestion: {
    fontSize: 16,
    fontWeight: "500",
    color: "#333",
    marginBottom: 15,
    lineHeight: 22,
  },
  optionsContainer: {
    gap: 10,
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
  },
  selectedOption: {
    borderColor: "#4CAF50",
    backgroundColor: "#E8F5E8",
  },
  optionRadio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#ddd",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  optionRadioSelected: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#4CAF50",
  },
  optionText: {
    fontSize: 14,
    color: "#333",
    flex: 1,
  },
  resultsContent: {
    padding: 20,
    maxHeight: height - 200,
  },
  scoreContainer: {
    alignItems: "center",
    marginBottom: 20,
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
    marginBottom: 20,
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
  explanationsContainer: {
    maxHeight: height - 400,
  },
  explanationsTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 15,
  },
  explanationItem: {
    marginBottom: 20,
    padding: 15,
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
  },
  explanationQuestion: {
    fontSize: 14,
    fontWeight: "500",
    color: "#333",
    marginBottom: 8,
  },
  explanationAnswer: {
    fontSize: 14,
    color: "#4CAF50",
    fontWeight: "500",
    marginBottom: 8,
  },
  explanationText: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
  },
  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4CAF50",
    paddingVertical: 15,
    borderRadius: 25,
  },
  submitButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
  retakeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2196F3",
    paddingVertical: 15,
    borderRadius: 25,
  },
  retakeButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
  headerControls: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 15,
  },
  difficultyButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f0f0f0",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  difficultyText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 5,
  },
  aiStatus: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E8",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  aiStatusText: {
    fontSize: 12,
    color: "#4CAF50",
    marginLeft: 4,
    fontWeight: "500",
  },
  aiButtons: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
  },
  aiButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
  },
  aiLessonButton: {
    backgroundColor: "#F3E5F5",
    borderColor: "#9C27B0",
  },
  aiQuestionsButton: {
    backgroundColor: "#FFF3E0",
    borderColor: "#FF9800",
  },
  clearHistoryButton: {
    backgroundColor: "#FFEBEE",
    borderColor: "#D32F2F",
  },
  aiButtonText: {
    fontSize: 12,
    fontWeight: "500",
    marginLeft: 4,
  },
  difficultyOptions: {
    padding: 20,
    gap: 15,
  },
  difficultyOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    backgroundColor: "white",
  },
  selectedDifficulty: {
    backgroundColor: "#4CAF50",
    borderColor: "#4CAF50",
  },
  difficultyOptionText: {
    fontSize: 16,
    color: "#333",
    fontWeight: "500",
  },
  selectedDifficultyText: {
    color: "white",
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  loadingContent: {
    backgroundColor: "white",
    padding: 30,
    borderRadius: 15,
    alignItems: "center",
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: "#333",
    fontWeight: "500",
  },
  mistakeText: {
    fontSize: 14,
    color: "#D32F2F",
    marginBottom: 8,
    lineHeight: 20,
  },
  tipText: {
    fontSize: 14,
    color: "#1976D2",
    marginBottom: 8,
    lineHeight: 20,
  },
  helpButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: "#f0f0f0",
  },
});

export default EnglishGrammarScreen;
