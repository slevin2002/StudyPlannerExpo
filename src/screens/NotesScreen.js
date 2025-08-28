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
  Image,
  FlatList,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system";
import { Linking } from "react-native";

const { width, height } = Dimensions.get("window");

const NotesScreen = () => {
  const [notes, setNotes] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [viewModalVisible, setViewModalVisible] = useState(false);
  const [imageViewerVisible, setImageViewerVisible] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [viewingNote, setViewingNote] = useState(null);
  const [viewingImage, setViewingImage] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [readAttachments, setReadAttachments] = useState({});
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    category: "general",
    tags: "",
    attachments: [],
  });

  useEffect(() => {
    loadNotes();
    loadReadAttachments();
  }, []);

  const loadReadAttachments = async () => {
    try {
      const savedReadAttachments = await AsyncStorage.getItem(
        "readAttachments"
      );
      if (savedReadAttachments) {
        setReadAttachments(JSON.parse(savedReadAttachments));
      }
    } catch (error) {
      console.error("Error loading read attachments:", error);
    }
  };

  const saveReadAttachments = async (newReadAttachments) => {
    try {
      await AsyncStorage.setItem(
        "readAttachments",
        JSON.stringify(newReadAttachments)
      );
      setReadAttachments(newReadAttachments);
    } catch (error) {
      console.error("Error saving read attachments:", error);
    }
  };

  const loadNotes = async () => {
    try {
      const savedNotes = await AsyncStorage.getItem("notes");
      if (savedNotes) {
        setNotes(JSON.parse(savedNotes));
      }
    } catch (error) {
      console.error("Error loading notes:", error);
    }
  };

  const saveNotes = async (newNotes) => {
    try {
      await AsyncStorage.setItem("notes", JSON.stringify(newNotes));
      setNotes(newNotes);
    } catch (error) {
      console.error("Error saving notes:", error);
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      content: "",
      category: "general",
      tags: "",
      attachments: [],
    });
    setEditingNote(null);
  };

  const openModal = (note = null) => {
    if (note) {
      setEditingNote(note);
      setFormData({
        title: note.title,
        content: note.content,
        category: note.category,
        tags: note.tags.join(", "),
        attachments: note.attachments || [],
      });
    } else {
      resetForm();
    }
    setModalVisible(true);
  };

  const openViewModal = (note) => {
    setViewingNote(note);
    setViewModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    resetForm();
  };

  const closeViewModal = () => {
    setViewModalVisible(false);
    setViewingNote(null);
  };

  // Attachment viewing functions
  const viewAttachment = async (attachment) => {
    try {
      if (attachment.type === "image") {
        // For images, show in image viewer
        setViewingImage(attachment);
        setImageViewerVisible(true);
      } else {
        // For documents, show file information
        Alert.alert(
          `View Document`,
          `File: ${attachment.name}\nSize: ${formatFileSize(
            attachment.size
          )}\nType: ${
            attachment.mimeType || "Unknown"
          }\n\nDocument viewing will be available in the next update. For now, you can access your files through your device's file manager.`,
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "File Info",
              onPress: () => {
                Alert.alert(
                  "File Information",
                  `Name: ${attachment.name}\nSize: ${formatFileSize(
                    attachment.size
                  )}\nType: ${
                    attachment.mimeType || "Unknown"
                  }\nCreated: ${new Date().toLocaleString()}\n\nFile is stored in the app's secure directory.`,
                  [{ text: "OK", style: "default" }]
                );
              },
            },
          ]
        );
      }
    } catch (error) {
      console.error("Error viewing attachment:", error);
      Alert.alert("Error", "Failed to access attachment information.");
    }
  };

  const closeImageViewer = () => {
    setImageViewerVisible(false);
    setViewingImage(null);
  };

  const toggleReadAttachment = (attachmentId) => {
    const newReadAttachments = { ...readAttachments };
    if (newReadAttachments[attachmentId]) {
      delete newReadAttachments[attachmentId];
    } else {
      newReadAttachments[attachmentId] = new Date().toISOString();
    }
    saveReadAttachments(newReadAttachments);
  };

  const isAttachmentRead = (attachmentId) => {
    return !!readAttachments[attachmentId];
  };

  // File Upload Functions
  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const fileName = `image_${Date.now()}.jpg`;
        const newPath = `${FileSystem.documentDirectory}attachments/${fileName}`;

        // Create directory if it doesn't exist
        await FileSystem.makeDirectoryAsync(
          `${FileSystem.documentDirectory}attachments`,
          { intermediates: true }
        );

        // Copy file to app directory
        await FileSystem.copyAsync({
          from: asset.uri,
          to: newPath,
        });

        const newAttachment = {
          id: Date.now().toString(),
          name: fileName,
          type: "image",
          uri: newPath,
          size: asset.fileSize || 0,
          originalUri: asset.uri,
          mimeType: asset.type || "image/jpeg",
          uploadDate: new Date().toISOString(),
        };

        setFormData((prev) => ({
          ...prev,
          attachments: [...prev.attachments, newAttachment],
        }));

        Alert.alert("Success", "Image attached successfully!");
      }
    } catch (error) {
      console.error("Error picking image:", error);
      Alert.alert("Error", "Failed to pick image. Please try again.");
    }
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          "application/pdf",
          "application/msword",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "text/plain",
          "application/vnd.ms-excel",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        ],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const fileName = asset.name || `document_${Date.now()}`;
        const newPath = `${FileSystem.documentDirectory}attachments/${fileName}`;

        // Create directory if it doesn't exist
        await FileSystem.makeDirectoryAsync(
          `${FileSystem.documentDirectory}attachments`,
          { intermediates: true }
        );

        // Copy file to app directory
        await FileSystem.copyAsync({
          from: asset.uri,
          to: newPath,
        });

        const newAttachment = {
          id: Date.now().toString(),
          name: fileName,
          type: "document",
          uri: newPath,
          size: asset.size || 0,
          originalUri: asset.uri,
          mimeType: asset.mimeType || "application/octet-stream",
          uploadDate: new Date().toISOString(),
        };

        setFormData((prev) => ({
          ...prev,
          attachments: [...prev.attachments, newAttachment],
        }));

        Alert.alert("Success", "Document attached successfully!");
      }
    } catch (error) {
      console.error("Error picking document:", error);
      Alert.alert("Error", "Failed to pick document. Please try again.");
    }
  };

  const removeAttachment = (attachmentId) => {
    setFormData((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((att) => att.id !== attachmentId),
    }));
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getFileIcon = (type) => {
    switch (type) {
      case "image":
        return "image";
      case "document":
        return "document-text";
      case "pdf":
        return "document";
      default:
        return "document";
    }
  };

  const handleSave = () => {
    if (!formData.title.trim()) {
      Alert.alert("Error", "Please enter a note title");
      return;
    }

    const newNote = {
      id: editingNote ? editingNote.id : Date.now().toString(),
      title: formData.title.trim(),
      content: formData.content.trim(),
      category: formData.category,
      tags: formData.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter((tag) => tag),
      attachments: formData.attachments,
      createdAt: editingNote ? editingNote.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    let newNotes;
    if (editingNote) {
      newNotes = notes.map((note) =>
        note.id === editingNote.id ? newNote : note
      );
    } else {
      newNotes = [newNote, ...notes];
    }

    saveNotes(newNotes);
    closeModal();
  };

  const deleteNote = (noteId) => {
    Alert.alert("Delete Note", "Are you sure you want to delete this note?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          const newNotes = notes.filter((note) => note.id !== noteId);
          saveNotes(newNotes);
        },
      },
    ]);
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case "study":
        return "#4CAF50";
      case "lecture":
        return "#2196F3";
      case "assignment":
        return "#FF9800";
      case "exam":
        return "#f44336";
      case "general":
        return "#9C27B0";
      default:
        return "#666";
    }
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case "study":
        return "book";
      case "lecture":
        return "school";
      case "assignment":
        return "document-text";
      case "exam":
        return "help-circle";
      case "general":
        return "document";
      default:
        return "document";
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  // Filter notes based on search and category
  const filteredNotes = notes.filter((note) => {
    const matchesSearch =
      note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.tags.some((tag) =>
        tag.toLowerCase().includes(searchQuery.toLowerCase())
      );
    const matchesCategory =
      selectedCategory === "all" || note.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = [
    "all",
    "study",
    "lecture",
    "assignment",
    "exam",
    "general",
  ];

  const AttachmentItem = ({ attachment, onRemove }) => (
    <View style={styles.attachmentItem}>
      <View style={styles.attachmentInfo}>
        <Ionicons
          name={getFileIcon(attachment.type)}
          size={20}
          color="#4CAF50"
        />
        <View style={styles.attachmentDetails}>
          <Text style={styles.attachmentName} numberOfLines={1}>
            {attachment.name}
          </Text>
          <Text style={styles.attachmentSize}>
            {formatFileSize(attachment.size)}
          </Text>
        </View>
      </View>
      <TouchableOpacity onPress={() => onRemove(attachment.id)}>
        <Ionicons name="close-circle" size={20} color="#f44336" />
      </TouchableOpacity>
    </View>
  );

  const NoteItem = ({ note }) => (
    <View style={styles.noteItem}>
      <TouchableOpacity
        style={styles.noteContent}
        onPress={() => openViewModal(note)}
      >
        <View style={styles.noteHeader}>
          <View style={styles.noteTitleContainer}>
            <View
              style={[
                styles.categoryBadge,
                { backgroundColor: getCategoryColor(note.category) },
              ]}
            >
              <Ionicons
                name={getCategoryIcon(note.category)}
                size={16}
                color="white"
              />
            </View>
            <Text style={styles.noteTitle} numberOfLines={1}>
              {note.title}
            </Text>
          </View>
          <TouchableOpacity onPress={() => deleteNote(note.id)}>
            <Ionicons name="trash-outline" size={20} color="#f44336" />
          </TouchableOpacity>
        </View>

        <Text style={styles.noteContent} numberOfLines={3}>
          {note.content}
        </Text>

        {/* Attachments Preview */}
        {note.attachments && note.attachments.length > 0 && (
          <View style={styles.attachmentsPreview}>
            <Ionicons name="attach" size={16} color="#666" />
            <Text style={styles.attachmentsText}>
              {note.attachments.length} attachment
              {note.attachments.length > 1 ? "s" : ""}
            </Text>
            {note.attachments.length > 0 && (
              <Text style={styles.readProgressText}>
                {
                  note.attachments.filter((att) => isAttachmentRead(att.id))
                    .length
                }
                /{note.attachments.length} read
              </Text>
            )}
          </View>
        )}

        <View style={styles.noteMeta}>
          <Text style={styles.noteDate}>{formatDate(note.updatedAt)}</Text>
          {note.tags.length > 0 && (
            <View style={styles.tagsContainer}>
              {note.tags.slice(0, 2).map((tag, index) => (
                <View key={index} style={styles.tag}>
                  <Text style={styles.tagText}>#{tag}</Text>
                </View>
              ))}
              {note.tags.length > 2 && (
                <Text style={styles.moreTags}>+{note.tags.length - 2}</Text>
              )}
            </View>
          )}
        </View>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#666" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search notes..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Ionicons name="close-circle" size={20} color="#666" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Category Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoryContainer}
      >
        {categories.map((category) => (
          <TouchableOpacity
            key={category}
            style={[
              styles.categoryButton,
              selectedCategory === category && styles.selectedCategory,
            ]}
            onPress={() => setSelectedCategory(category)}
          >
            <Text
              style={[
                styles.categoryButtonText,
                selectedCategory === category && styles.selectedCategoryText,
              ]}
            >
              {category.charAt(0).toUpperCase() + category.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Notes List */}
      <ScrollView style={styles.notesList}>
        {filteredNotes.length > 0 ? (
          filteredNotes.map((note) => <NoteItem key={note.id} note={note} />)
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={48} color="#ccc" />
            <Text style={styles.emptyText}>
              {searchQuery || selectedCategory !== "all"
                ? "No notes found"
                : "No notes yet"}
            </Text>
            <Text style={styles.emptySubtext}>
              {searchQuery || selectedCategory !== "all"
                ? "Try adjusting your search or filters"
                : "Create your first note to get started"}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Add Note Button */}
      <TouchableOpacity style={styles.addButton} onPress={() => openModal()}>
        <Ionicons name="add" size={24} color="white" />
      </TouchableOpacity>

      {/* Image Viewer Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={imageViewerVisible}
        onRequestClose={closeImageViewer}
      >
        <View style={styles.imageViewerOverlay}>
          <View style={styles.imageViewerHeader}>
            <Text style={styles.imageViewerTitle}>
              {viewingImage?.name || "Image"}
            </Text>
            <TouchableOpacity onPress={closeImageViewer}>
              <Ionicons name="close" size={24} color="white" />
            </TouchableOpacity>
          </View>
          <View style={styles.imageViewerContent}>
            <Image
              source={{ uri: viewingImage?.originalUri || viewingImage?.uri }}
              style={styles.fullScreenImage}
              resizeMode="contain"
            />
          </View>
        </View>
      </Modal>

      {/* View Note Modal - Reading Mode */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={viewModalVisible}
        onRequestClose={closeViewModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.viewModalContent}>
            <View style={styles.viewModalHeader}>
              <View style={styles.viewModalTitleContainer}>
                <View
                  style={[
                    styles.categoryBadge,
                    {
                      backgroundColor: getCategoryColor(viewingNote?.category),
                    },
                  ]}
                >
                  <Ionicons
                    name={getCategoryIcon(viewingNote?.category)}
                    size={16}
                    color="white"
                  />
                </View>
                <Text style={styles.viewModalTitle}>{viewingNote?.title}</Text>
              </View>
              <View style={styles.viewModalActions}>
                <TouchableOpacity
                  style={styles.viewActionButton}
                  onPress={() => {
                    closeViewModal();
                    openModal(viewingNote);
                  }}
                >
                  <Ionicons name="create-outline" size={20} color="#4CAF50" />
                </TouchableOpacity>
                <TouchableOpacity onPress={closeViewModal}>
                  <Ionicons name="close" size={24} color="#666" />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView style={styles.viewModalBody}>
              <Text style={styles.viewNoteContent}>{viewingNote?.content}</Text>

              {/* Attachments in Reading Mode */}
              {viewingNote?.attachments &&
                viewingNote.attachments.length > 0 && (
                  <View style={styles.viewAttachmentsSection}>
                    <Text style={styles.viewAttachmentsTitle}>
                      Attachments ({viewingNote.attachments.length})
                    </Text>
                    {viewingNote.attachments.map((attachment) => (
                      <View
                        key={attachment.id}
                        style={styles.viewAttachmentItem}
                      >
                        <TouchableOpacity
                          style={styles.viewAttachmentContent}
                          onPress={() => viewAttachment(attachment)}
                        >
                          <Ionicons
                            name={getFileIcon(attachment.type)}
                            size={24}
                            color={
                              isAttachmentRead(attachment.id)
                                ? "#4CAF50"
                                : "#666"
                            }
                          />
                          <View style={styles.viewAttachmentDetails}>
                            <Text
                              style={[
                                styles.viewAttachmentName,
                                isAttachmentRead(attachment.id) &&
                                  styles.readAttachmentName,
                              ]}
                            >
                              {attachment.name}
                            </Text>
                            <Text style={styles.viewAttachmentSize}>
                              {formatFileSize(attachment.size)}
                            </Text>
                            {isAttachmentRead(attachment.id) && (
                              <Text style={styles.readDate}>
                                Read:{" "}
                                {formatDate(readAttachments[attachment.id])}
                              </Text>
                            )}
                          </View>
                          <Ionicons
                            name="open-outline"
                            size={20}
                            color="#666"
                          />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            styles.readButton,
                            isAttachmentRead(attachment.id) &&
                              styles.readButtonActive,
                          ]}
                          onPress={() => toggleReadAttachment(attachment.id)}
                        >
                          <Ionicons
                            name={
                              isAttachmentRead(attachment.id)
                                ? "checkmark-circle"
                                : "checkmark-circle-outline"
                            }
                            size={24}
                            color={
                              isAttachmentRead(attachment.id)
                                ? "#4CAF50"
                                : "#ccc"
                            }
                          />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}

              {/* Tags in Reading Mode */}
              {viewingNote?.tags && viewingNote.tags.length > 0 && (
                <View style={styles.viewTagsSection}>
                  <Text style={styles.viewTagsTitle}>Tags:</Text>
                  <View style={styles.viewTagsContainer}>
                    {viewingNote.tags.map((tag, index) => (
                      <View key={index} style={styles.viewTag}>
                        <Text style={styles.viewTagText}>#{tag}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              <View style={styles.viewNoteMeta}>
                <Text style={styles.viewNoteDate}>
                  Created: {formatDate(viewingNote?.createdAt)}
                </Text>
                <Text style={styles.viewNoteDate}>
                  Updated: {formatDate(viewingNote?.updatedAt)}
                </Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Note Modal */}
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
                {editingNote ? "Edit Note" : "New Note"}
              </Text>
              <TouchableOpacity onPress={closeModal}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.form}>
              <TextInput
                style={styles.input}
                placeholder="Note Title"
                value={formData.title}
                onChangeText={(text) =>
                  setFormData({ ...formData, title: text })
                }
              />

              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Write your note here..."
                value={formData.content}
                onChangeText={(text) =>
                  setFormData({ ...formData, content: text })
                }
                multiline
                numberOfLines={8}
                textAlignVertical="top"
              />

              {/* File Upload Section */}
              <View style={styles.uploadSection}>
                <Text style={styles.uploadTitle}>Attachments</Text>
                <View style={styles.uploadButtons}>
                  <TouchableOpacity
                    style={styles.uploadButton}
                    onPress={pickImage}
                  >
                    <Ionicons name="image-outline" size={20} color="#4CAF50" />
                    <Text style={styles.uploadButtonText}>Add Image</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.uploadButton}
                    onPress={pickDocument}
                  >
                    <Ionicons
                      name="document-text-outline"
                      size={20}
                      color="#2196F3"
                    />
                    <Text style={styles.uploadButtonText}>Add Document</Text>
                  </TouchableOpacity>
                </View>

                {/* Attachments List */}
                {formData.attachments.length > 0 && (
                  <View style={styles.attachmentsList}>
                    <Text style={styles.attachmentsTitle}>
                      Attached Files ({formData.attachments.length})
                    </Text>
                    {formData.attachments.map((attachment) => (
                      <AttachmentItem
                        key={attachment.id}
                        attachment={attachment}
                        onRemove={removeAttachment}
                      />
                    ))}
                  </View>
                )}
              </View>

              <Text style={styles.formLabel}>Category:</Text>
              <View style={styles.categoryOptions}>
                {["study", "lecture", "assignment", "exam", "general"].map(
                  (category) => (
                    <TouchableOpacity
                      key={category}
                      style={[
                        styles.categoryOption,
                        formData.category === category &&
                          styles.selectedCategoryOption,
                        { borderColor: getCategoryColor(category) },
                      ]}
                      onPress={() => setFormData({ ...formData, category })}
                    >
                      <Ionicons
                        name={getCategoryIcon(category)}
                        size={16}
                        color={
                          formData.category === category
                            ? getCategoryColor(category)
                            : "#666"
                        }
                      />
                      <Text
                        style={[
                          styles.categoryOptionText,
                          formData.category === category && {
                            color: getCategoryColor(category),
                          },
                        ]}
                      >
                        {category.charAt(0).toUpperCase() + category.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  )
                )}
              </View>

              <TextInput
                style={styles.input}
                placeholder="Tags (comma separated)"
                value={formData.tags}
                onChangeText={(text) =>
                  setFormData({ ...formData, tags: text })
                }
              />
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={closeModal}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                <Text style={styles.saveButtonText}>Save</Text>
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
  searchContainer: {
    backgroundColor: "white",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    borderRadius: 25,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
  },
  categoryContainer: {
    backgroundColor: "white",
    paddingVertical: 15,
    paddingHorizontal: 20,
  },
  categoryButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#f5f5f5",
    marginRight: 10,
  },
  selectedCategory: {
    backgroundColor: "#4CAF50",
  },
  categoryButtonText: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  selectedCategoryText: {
    color: "white",
  },
  notesList: {
    flex: 1,
    padding: 20,
  },
  noteItem: {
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
  noteContent: {
    padding: 15,
  },
  noteHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  noteTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  categoryBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  noteTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    flex: 1,
  },
  noteContent: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
    marginBottom: 10,
  },
  attachmentsPreview: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  attachmentsText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 5,
  },
  readProgressText: {
    fontSize: 11,
    color: "#4CAF50",
    marginLeft: 10,
    fontWeight: "500",
  },
  noteMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  noteDate: {
    fontSize: 12,
    color: "#999",
  },
  tagsContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  tag: {
    backgroundColor: "#f0f0f0",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 5,
  },
  tagText: {
    fontSize: 12,
    color: "#666",
  },
  moreTags: {
    fontSize: 12,
    color: "#999",
    marginLeft: 5,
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
    height: 200,
  },
  uploadSection: {
    marginBottom: 15,
  },
  uploadTitle: {
    fontSize: 16,
    color: "#333",
    marginBottom: 10,
    fontWeight: "600",
  },
  uploadButtons: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 15,
  },
  uploadButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    backgroundColor: "#f9f9f9",
  },
  uploadButtonText: {
    fontSize: 14,
    color: "#333",
    marginLeft: 5,
  },
  attachmentsList: {
    marginTop: 10,
  },
  attachmentsTitle: {
    fontSize: 14,
    color: "#666",
    marginBottom: 10,
  },
  attachmentItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 10,
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
    marginBottom: 8,
  },
  attachmentInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  attachmentDetails: {
    marginLeft: 10,
    flex: 1,
  },
  attachmentName: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
  },
  attachmentSize: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  formLabel: {
    fontSize: 16,
    color: "#333",
    marginBottom: 10,
    fontWeight: "600",
  },
  categoryOptions: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 15,
    gap: 10,
  },
  categoryOption: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  selectedCategoryOption: {
    backgroundColor: "rgba(76, 175, 80, 0.1)",
  },
  categoryOptionText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 5,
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
  // Reading Mode Styles
  viewModalContent: {
    backgroundColor: "white",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "95%",
    minHeight: "80%",
  },
  viewModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    backgroundColor: "#f8f9fa",
  },
  viewModalTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  viewModalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    flex: 1,
    marginLeft: 10,
  },
  viewModalActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  viewActionButton: {
    padding: 8,
    marginRight: 10,
    borderRadius: 8,
    backgroundColor: "#f0f0f0",
  },
  viewModalBody: {
    flex: 1,
    padding: 20,
  },
  viewNoteContent: {
    fontSize: 16,
    color: "#333",
    lineHeight: 24,
    marginBottom: 20,
    textAlign: "justify",
  },
  viewAttachmentsSection: {
    marginBottom: 20,
    padding: 15,
    backgroundColor: "#f8f9fa",
    borderRadius: 12,
  },
  viewAttachmentsTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 10,
  },
  viewAttachmentItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    backgroundColor: "white",
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  viewAttachmentContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  viewAttachmentDetails: {
    marginLeft: 10,
    flex: 1,
  },
  viewAttachmentName: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
  },
  viewAttachmentSize: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  readAttachmentName: {
    color: "#4CAF50",
    fontWeight: "600",
  },
  readDate: {
    fontSize: 10,
    color: "#4CAF50",
    marginTop: 2,
    fontStyle: "italic",
  },
  readButton: {
    padding: 5,
    marginLeft: 10,
  },
  readButtonActive: {
    backgroundColor: "rgba(76, 175, 80, 0.1)",
    borderRadius: 15,
  },
  viewTagsSection: {
    marginBottom: 20,
  },
  viewTagsTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 10,
  },
  viewTagsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  viewTag: {
    backgroundColor: "#e3f2fd",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 8,
  },
  viewTagText: {
    fontSize: 14,
    color: "#1976d2",
    fontWeight: "500",
  },
  viewNoteMeta: {
    padding: 15,
    backgroundColor: "#f8f9fa",
    borderRadius: 12,
    marginTop: 10,
  },
  viewNoteDate: {
    fontSize: 12,
    color: "#666",
    marginBottom: 5,
  },
  // Image Viewer Styles
  imageViewerOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.9)",
  },
  imageViewerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    paddingTop: 50,
  },
  imageViewerTitle: {
    fontSize: 18,
    color: "white",
    fontWeight: "600",
    flex: 1,
  },
  imageViewerContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  fullScreenImage: {
    width: width,
    height: height * 0.7,
  },
});

export default NotesScreen;
