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
  Animated,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";

const { width, height } = Dimensions.get("window");

const FlashcardsScreen = () => {
  const [flashcards, setFlashcards] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [studyModalVisible, setStudyModalVisible] = useState(false);
  const [editingDeck, setEditingDeck] = useState(null);
  const [currentDeck, setCurrentDeck] = useState(null);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    subject: "",
    cards: [],
  });
  const [cardFormData, setCardFormData] = useState({
    question: "",
    answer: "",
  });
  const [showCardForm, setShowCardForm] = useState(false);
  const [flipAnimation] = useState(new Animated.Value(0));

  useEffect(() => {
    loadFlashcards();
  }, []);

  const loadFlashcards = async () => {
    try {
      const savedFlashcards = await AsyncStorage.getItem("flashcards");
      if (savedFlashcards) {
        setFlashcards(JSON.parse(savedFlashcards));
      }
    } catch (error) {
      console.error("Error loading flashcards:", error);
    }
  };

  const saveFlashcards = async (newFlashcards) => {
    try {
      await AsyncStorage.setItem("flashcards", JSON.stringify(newFlashcards));
      setFlashcards(newFlashcards);
    } catch (error) {
      console.error("Error saving flashcards:", error);
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      subject: "",
      cards: [],
    });
    setCardFormData({
      question: "",
      answer: "",
    });
    setEditingDeck(null);
    setShowCardForm(false);
  };

  const openModal = (deck = null) => {
    if (deck) {
      setEditingDeck(deck);
      setFormData({
        title: deck.title,
        description: deck.description,
        subject: deck.subject,
        cards: deck.cards || [],
      });
    } else {
      resetForm();
    }
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    resetForm();
  };

  const addCard = () => {
    if (!cardFormData.question.trim() || !cardFormData.answer.trim()) {
      Alert.alert("Error", "Please enter both question and answer");
      return;
    }

    const newCard = {
      id: Date.now().toString(),
      question: cardFormData.question.trim(),
      answer: cardFormData.answer.trim(),
      createdAt: new Date().toISOString(),
    };

    setFormData((prev) => ({
      ...prev,
      cards: [...prev.cards, newCard],
    }));

    setCardFormData({
      question: "",
      answer: "",
    });
    setShowCardForm(false);
  };

  const removeCard = (cardId) => {
    setFormData((prev) => ({
      ...prev,
      cards: prev.cards.filter((card) => card.id !== cardId),
    }));
  };

  const handleSave = () => {
    if (!formData.title.trim()) {
      Alert.alert("Error", "Please enter a deck title");
      return;
    }

    if (formData.cards.length === 0) {
      Alert.alert("Error", "Please add at least one card");
      return;
    }

    const newDeck = {
      id: editingDeck ? editingDeck.id : Date.now().toString(),
      title: formData.title.trim(),
      description: formData.description.trim(),
      subject: formData.subject.trim(),
      cards: formData.cards,
      createdAt: editingDeck ? editingDeck.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      studyCount: editingDeck ? editingDeck.studyCount || 0 : 0,
    };

    let newFlashcards;
    if (editingDeck) {
      newFlashcards = flashcards.map((deck) =>
        deck.id === editingDeck.id ? newDeck : deck
      );
    } else {
      newFlashcards = [newDeck, ...flashcards];
    }

    saveFlashcards(newFlashcards);
    closeModal();
  };

  const deleteDeck = (deckId) => {
    Alert.alert(
      "Delete Deck",
      "Are you sure you want to delete this flashcard deck?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            const newFlashcards = flashcards.filter(
              (deck) => deck.id !== deckId
            );
            saveFlashcards(newFlashcards);
          },
        },
      ]
    );
  };

  const startStudy = (deck) => {
    setCurrentDeck(deck);
    setCurrentCardIndex(0);
    setIsFlipped(false);
    setStudyModalVisible(true);
    flipAnimation.setValue(0);
  };

  const flipCard = () => {
    setIsFlipped(!isFlipped);
    Animated.spring(flipAnimation, {
      toValue: isFlipped ? 0 : 1,
      useNativeDriver: true,
    }).start();
  };

  const nextCard = () => {
    if (currentCardIndex < currentDeck.cards.length - 1) {
      setCurrentCardIndex(currentCardIndex + 1);
      setIsFlipped(false);
      flipAnimation.setValue(0);
    }
  };

  const previousCard = () => {
    if (currentCardIndex > 0) {
      setCurrentCardIndex(currentCardIndex - 1);
      setIsFlipped(false);
      flipAnimation.setValue(0);
    }
  };

  const closeStudyModal = () => {
    setStudyModalVisible(false);
    setCurrentDeck(null);
    setCurrentCardIndex(0);
    setIsFlipped(false);
  };

  const getSubjectColor = (subject) => {
    const colors = {
      math: "#FF6B6B",
      science: "#4ECDC4",
      history: "#45B7D1",
      english: "#96CEB4",
      literature: "#FFEAA7",
      physics: "#DDA0DD",
      chemistry: "#98D8C8",
      biology: "#F7DC6F",
      default: "#9B59B6",
    };
    return colors[subject.toLowerCase()] || colors.default;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const DeckItem = ({ deck }) => (
    <View style={styles.deckItem}>
      <TouchableOpacity
        style={styles.deckContent}
        onPress={() => startStudy(deck)}
      >
        <View style={styles.deckHeader}>
          <View style={styles.deckTitleContainer}>
            <View
              style={[
                styles.subjectBadge,
                { backgroundColor: getSubjectColor(deck.subject) },
              ]}
            >
              <Ionicons name="school" size={16} color="white" />
            </View>
            <Text style={styles.deckTitle} numberOfLines={1}>
              {deck.title}
            </Text>
          </View>
          <View style={styles.deckActions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => openModal(deck)}
            >
              <Ionicons name="create-outline" size={20} color="#4CAF50" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => deleteDeck(deck.id)}
            >
              <Ionicons name="trash-outline" size={20} color="#f44336" />
            </TouchableOpacity>
          </View>
        </View>

        {deck.description && (
          <Text style={styles.deckDescription} numberOfLines={2}>
            {deck.description}
          </Text>
        )}

        <View style={styles.deckMeta}>
          <View style={styles.metaItem}>
            <Ionicons name="card" size={16} color="#666" />
            <Text style={styles.metaText}>{deck.cards.length} cards</Text>
          </View>
          <View style={styles.metaItem}>
            <Ionicons name="book" size={16} color="#666" />
            <Text style={styles.metaText}>{deck.studyCount || 0} studies</Text>
          </View>
          <Text style={styles.deckDate}>{formatDate(deck.updatedAt)}</Text>
        </View>
      </TouchableOpacity>
    </View>
  );

  const frontInterpolate = flipAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  const backInterpolate = flipAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: ["180deg", "360deg"],
  });

  const frontAnimatedStyle = {
    transform: [{ rotateY: frontInterpolate }],
  };

  const backAnimatedStyle = {
    transform: [{ rotateY: backInterpolate }],
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Flashcards</Text>
        <Text style={styles.headerSubtitle}>
          Create and study flashcards for better memorization
        </Text>
      </View>

      {/* Flashcards List */}
      <ScrollView style={styles.decksList}>
        {flashcards.length > 0 ? (
          flashcards.map((deck) => <DeckItem key={deck.id} deck={deck} />)
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="card-outline" size={48} color="#ccc" />
            <Text style={styles.emptyText}>No flashcard decks yet</Text>
            <Text style={styles.emptySubtext}>
              Create your first deck to start studying
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Add Deck Button */}
      <TouchableOpacity style={styles.addButton} onPress={() => openModal()}>
        <Ionicons name="add" size={24} color="white" />
      </TouchableOpacity>

      {/* Create/Edit Deck Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingDeck ? "Edit Deck" : "New Flashcard Deck"}
              </Text>
              <TouchableOpacity onPress={closeModal}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.form}>
              <TextInput
                style={styles.input}
                placeholder="Deck Title"
                value={formData.title}
                onChangeText={(text) =>
                  setFormData({ ...formData, title: text })
                }
              />

              <TextInput
                style={styles.input}
                placeholder="Subject (e.g., Math, Science, History)"
                value={formData.subject}
                onChangeText={(text) =>
                  setFormData({ ...formData, subject: text })
                }
              />

              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Description (optional)"
                value={formData.description}
                onChangeText={(text) =>
                  setFormData({ ...formData, description: text })
                }
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />

              {/* Cards Section */}
              <View style={styles.cardsSection}>
                <View style={styles.cardsHeader}>
                  <Text style={styles.cardsTitle}>
                    Cards ({formData.cards.length})
                  </Text>
                  <TouchableOpacity
                    style={styles.addCardButton}
                    onPress={() => setShowCardForm(true)}
                  >
                    <Ionicons name="add" size={20} color="#4CAF50" />
                    <Text style={styles.addCardButtonText}>Add Card</Text>
                  </TouchableOpacity>
                </View>

                {/* Add Card Form */}
                {showCardForm && (
                  <View style={styles.cardForm}>
                    <TextInput
                      style={styles.input}
                      placeholder="Question"
                      value={cardFormData.question}
                      onChangeText={(text) =>
                        setCardFormData({ ...cardFormData, question: text })
                      }
                      multiline
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="Answer"
                      value={cardFormData.answer}
                      onChangeText={(text) =>
                        setCardFormData({ ...cardFormData, answer: text })
                      }
                      multiline
                    />
                    <View style={styles.cardFormActions}>
                      <TouchableOpacity
                        style={styles.cancelCardButton}
                        onPress={() => {
                          setShowCardForm(false);
                          setCardFormData({ question: "", answer: "" });
                        }}
                      >
                        <Text style={styles.cancelCardButtonText}>Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.saveCardButton}
                        onPress={addCard}
                      >
                        <Text style={styles.saveCardButtonText}>Add Card</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* Cards List */}
                {formData.cards.map((card, index) => (
                  <View key={card.id} style={styles.cardItem}>
                    <View style={styles.cardNumber}>
                      <Text style={styles.cardNumberText}>{index + 1}</Text>
                    </View>
                    <View style={styles.cardContent}>
                      <Text style={styles.cardQuestion} numberOfLines={2}>
                        {card.question}
                      </Text>
                      <Text style={styles.cardAnswer} numberOfLines={1}>
                        {card.answer}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.removeCardButton}
                      onPress={() => removeCard(card.id)}
                    >
                      <Ionicons name="close-circle" size={20} color="#f44336" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={closeModal}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                <Text style={styles.saveButtonText}>Save Deck</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Study Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={studyModalVisible}
        onRequestClose={closeStudyModal}
      >
        <View style={styles.studyModalOverlay}>
          <View style={styles.studyModalContent}>
            <View style={styles.studyHeader}>
              <TouchableOpacity onPress={closeStudyModal}>
                <Ionicons name="close" size={24} color="white" />
              </TouchableOpacity>
              <Text style={styles.studyTitle}>{currentDeck?.title}</Text>
              <Text style={styles.studyProgress}>
                {currentCardIndex + 1} / {currentDeck?.cards.length}
              </Text>
            </View>

            <View style={styles.cardContainer}>
              <TouchableOpacity onPress={flipCard} style={styles.cardWrapper}>
                <Animated.View style={[styles.card, frontAnimatedStyle]}>
                  <Text style={styles.cardText}>
                    {currentDeck?.cards[currentCardIndex]?.question}
                  </Text>
                  <Text style={styles.cardHint}>Tap to flip</Text>
                </Animated.View>
                <Animated.View
                  style={[styles.card, styles.cardBack, backAnimatedStyle]}
                >
                  <Text style={styles.cardText}>
                    {currentDeck?.cards[currentCardIndex]?.answer}
                  </Text>
                  <Text style={styles.cardHint}>Tap to flip back</Text>
                </Animated.View>
              </TouchableOpacity>
            </View>

            <View style={styles.studyControls}>
              <TouchableOpacity
                style={[
                  styles.navButton,
                  currentCardIndex === 0 && styles.navButtonDisabled,
                ]}
                onPress={previousCard}
                disabled={currentCardIndex === 0}
              >
                <Ionicons name="chevron-back" size={24} color="white" />
                <Text style={styles.navButtonText}>Previous</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.navButton,
                  currentCardIndex === currentDeck?.cards.length - 1 &&
                    styles.navButtonDisabled,
                ]}
                onPress={nextCard}
                disabled={currentCardIndex === currentDeck?.cards.length - 1}
              >
                <Text style={styles.navButtonText}>Next</Text>
                <Ionicons name="chevron-forward" size={24} color="white" />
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
  decksList: {
    flex: 1,
    padding: 20,
  },
  deckItem: {
    backgroundColor: "white",
    marginBottom: 15,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  deckContent: {
    padding: 15,
  },
  deckHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  deckTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  subjectBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  deckTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    flex: 1,
  },
  deckActions: {
    flexDirection: "row",
  },
  actionButton: {
    padding: 5,
    marginLeft: 10,
  },
  deckDescription: {
    fontSize: 14,
    color: "#666",
    marginBottom: 10,
    lineHeight: 20,
  },
  deckMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  metaText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 5,
  },
  deckDate: {
    fontSize: 12,
    color: "#999",
  },
  emptyState: {
    alignItems: "center",
    padding: 60,
    backgroundColor: "white",
    borderRadius: 12,
  },
  emptyText: {
    fontSize: 18,
    color: "#999",
    marginTop: 15,
    fontWeight: "600",
  },
  emptySubtext: {
    fontSize: 14,
    color: "#ccc",
    marginTop: 5,
    textAlign: "center",
  },
  addButton: {
    position: "absolute",
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#4CAF50",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "white",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "90%",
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
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  form: {
    padding: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 15,
  },
  textArea: {
    height: 80,
  },
  cardsSection: {
    marginTop: 10,
  },
  cardsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  cardsTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  addCardButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 8,
    borderRadius: 8,
    backgroundColor: "#f0f8f0",
  },
  addCardButtonText: {
    fontSize: 14,
    color: "#4CAF50",
    marginLeft: 5,
    fontWeight: "500",
  },
  cardForm: {
    backgroundColor: "#f9f9f9",
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  cardFormActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 10,
  },
  cancelCardButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginRight: 10,
  },
  cancelCardButtonText: {
    fontSize: 14,
    color: "#666",
  },
  saveCardButton: {
    backgroundColor: "#4CAF50",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 6,
  },
  saveCardButtonText: {
    fontSize: 14,
    color: "white",
    fontWeight: "500",
  },
  cardItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
    marginBottom: 8,
  },
  cardNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#4CAF50",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  cardNumberText: {
    fontSize: 12,
    color: "white",
    fontWeight: "600",
  },
  cardContent: {
    flex: 1,
  },
  cardQuestion: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
    marginBottom: 2,
  },
  cardAnswer: {
    fontSize: 12,
    color: "#666",
  },
  removeCardButton: {
    padding: 5,
  },
  modalActions: {
    flexDirection: "row",
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  cancelButton: {
    flex: 1,
    padding: 15,
    marginRight: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    alignItems: "center",
  },
  cancelButtonText: {
    fontSize: 16,
    color: "#666",
  },
  saveButton: {
    flex: 1,
    padding: 15,
    marginLeft: 10,
    borderRadius: 8,
    backgroundColor: "#4CAF50",
    alignItems: "center",
  },
  saveButtonText: {
    fontSize: 16,
    color: "white",
    fontWeight: "600",
  },
  studyModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.9)",
  },
  studyModalContent: {
    flex: 1,
    padding: 20,
  },
  studyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 50,
    marginBottom: 30,
  },
  studyTitle: {
    fontSize: 18,
    color: "white",
    fontWeight: "600",
    flex: 1,
    textAlign: "center",
  },
  studyProgress: {
    fontSize: 14,
    color: "#ccc",
  },
  cardContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  cardWrapper: {
    width: width - 80,
    height: height * 0.4,
  },
  card: {
    width: "100%",
    height: "100%",
    backgroundColor: "white",
    borderRadius: 20,
    padding: 30,
    justifyContent: "center",
    alignItems: "center",
    backfaceVisibility: "hidden",
    position: "absolute",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  cardBack: {
    backgroundColor: "#4CAF50",
  },
  cardText: {
    fontSize: 18,
    color: "#333",
    textAlign: "center",
    lineHeight: 26,
    fontWeight: "500",
  },
  cardHint: {
    fontSize: 12,
    color: "#999",
    marginTop: 20,
    textAlign: "center",
  },
  studyControls: {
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
});

export default FlashcardsScreen;
