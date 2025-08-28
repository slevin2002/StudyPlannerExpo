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
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import {
  initializeCloudAI,
  loadCloudAIConfig,
  isCloudAIConfigured,
  getAvailableProviders,
  getProviderSetupInstructions,
  testCloudAIConnection,
} from "../utils/cloudAI";
import { quickConfigure } from "../../configure-api";

const CloudAIConfigScreen = ({ navigation }) => {
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [apiKey, setApiKey] = useState("");
  const [endpoint, setEndpoint] = useState("");
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [currentProvider, setCurrentProvider] = useState(null);
  const [isConfigured, setIsConfigured] = useState(false);

  const providers = getAvailableProviders();

  useEffect(() => {
    loadConfiguration();
  }, []);

  const loadConfiguration = async () => {
    const configured = await loadCloudAIConfig();
    setIsConfigured(configured);
  };

  const handleProviderSelect = (provider) => {
    setSelectedProvider(provider);
    setShowSetupModal(true);
  };

  const handleSaveConfiguration = async () => {
    if (!selectedProvider || !apiKey.trim()) {
      Alert.alert("Error", "Please select a provider and enter an API key.");
      return;
    }

    try {
      const success = await initializeCloudAI(
        selectedProvider.id,
        apiKey.trim(),
        endpoint.trim() || null
      );

      if (success) {
        Alert.alert(
          "Success",
          `Cloud AI configured with ${selectedProvider.name}`,
          [
            {
              text: "OK",
              onPress: () => {
                setShowSetupModal(false);
                setSelectedProvider(null);
                setApiKey("");
                setEndpoint("");
                loadConfiguration();
              },
            },
          ]
        );
      } else {
        Alert.alert("Error", "Failed to save configuration. Please try again.");
      }
    } catch (error) {
      Alert.alert("Error", `Configuration failed: ${error.message}`);
    }
  };

  const handleTestConnection = async () => {
    if (!isCloudAIConfigured()) {
      Alert.alert("Error", "Please configure Cloud AI first.");
      return;
    }

    Alert.alert(
      "Test Connection",
      "This will test the connection to your configured Cloud AI provider. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Test",
          onPress: async () => {
            try {
              const result = await testCloudAIConnection();
              if (result.success) {
                Alert.alert(
                  "✅ Connection Successful!",
                  "Your Cloud AI provider is working correctly. You can now use AI-powered grammar features."
                );
              } else {
                Alert.alert(
                  "❌ Connection Failed",
                  `Error: ${result.error}\n\nPlease check your API key and endpoint configuration.`
                );
              }
            } catch (error) {
              Alert.alert(
                "❌ Test Failed",
                `An error occurred: ${error.message}`
              );
            }
          },
        },
      ]
    );
  };

  const openSetupUrl = (url) => {
    Linking.openURL(url);
  };

  const handleQuickSetup = async () => {
    Alert.alert(
      "Quick Setup",
      "This will configure your Google Cloud API key automatically. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Setup",
          onPress: async () => {
            try {
              const success = await quickConfigure();
              if (success) {
                Alert.alert(
                  "✅ Setup Complete!",
                  "Your Google Cloud API key has been configured. Please restart the app and test the connection.",
                  [
                    {
                      text: "OK",
                      onPress: () => {
                        loadConfiguration();
                      },
                    },
                  ]
                );
              } else {
                Alert.alert(
                  "❌ Setup Failed",
                  "Failed to configure API key. Please try again."
                );
              }
            } catch (error) {
              Alert.alert("❌ Setup Error", `Error: ${error.message}`);
            }
          },
        },
      ]
    );
  };

  const getProviderIcon = (providerId) => {
    const icons = {
      google: "logo-google",
      azure: "logo-microsoft",
      aws: "cloud",
      anthropic: "sparkles",
    };
    return icons[providerId] || "cloud";
  };

  const getProviderColor = (providerId) => {
    const colors = {
      google: "#4285F4",
      azure: "#0078D4",
      aws: "#FF9900",
      anthropic: "#D97706",
    };
    return colors[providerId] || "#666";
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cloud AI Configuration</Text>
        <View style={styles.headerRight}>
          {isConfigured && (
            <View style={styles.configuredBadge}>
              <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
              <Text style={styles.configuredText}>Configured</Text>
            </View>
          )}
        </View>
      </View>

      {/* Status Section */}
      <View style={styles.statusSection}>
        <Text style={styles.statusTitle}>Current Status</Text>
        <View style={styles.statusCard}>
          {isConfigured ? (
            <View style={styles.statusContent}>
              <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
              <Text style={styles.statusText}>
                Cloud AI is configured and ready to use
              </Text>
              <TouchableOpacity
                style={styles.testButton}
                onPress={handleTestConnection}
              >
                <Ionicons name="flash" size={16} color="white" />
                <Text style={styles.testButtonText}>Test Connection</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.statusContent}>
              <Ionicons name="warning" size={24} color="#FF9800" />
              <Text style={styles.statusText}>
                No Cloud AI provider configured
              </Text>
              <Text style={styles.statusSubtext}>
                Configure a provider to use AI-powered grammar features
              </Text>
              <TouchableOpacity
                style={styles.quickSetupButton}
                onPress={handleQuickSetup}
              >
                <Ionicons name="rocket" size={16} color="white" />
                <Text style={styles.quickSetupButtonText}>
                  Quick Setup (Google Cloud)
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      {/* Providers Section */}
      <View style={styles.providersSection}>
        <Text style={styles.sectionTitle}>Available Providers</Text>
        <Text style={styles.sectionSubtitle}>
          Choose a cloud AI provider to generate grammar content
        </Text>

        <ScrollView style={styles.providersList}>
          {providers.map((provider) => (
            <TouchableOpacity
              key={provider.id}
              style={styles.providerCard}
              onPress={() => handleProviderSelect(provider)}
            >
              <View style={styles.providerHeader}>
                <View
                  style={[
                    styles.providerIcon,
                    { backgroundColor: getProviderColor(provider.id) },
                  ]}
                >
                  <Ionicons
                    name={getProviderIcon(provider.id)}
                    size={24}
                    color="white"
                  />
                </View>
                <View style={styles.providerInfo}>
                  <Text style={styles.providerName}>{provider.name}</Text>
                  <Text style={styles.providerDescription}>
                    {provider.description}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#666" />
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Setup Modal */}
      <Modal
        visible={showSetupModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSetupModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Configure {selectedProvider?.name}
              </Text>
              <TouchableOpacity onPress={() => setShowSetupModal(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {/* Setup Instructions */}
              {selectedProvider && (
                <View style={styles.setupInstructions}>
                  <Text style={styles.instructionsTitle}>
                    Setup Instructions
                  </Text>
                  {getProviderSetupInstructions(selectedProvider.id)?.steps.map(
                    (step, index) => (
                      <Text key={index} style={styles.instructionStep}>
                        {step}
                      </Text>
                    )
                  )}

                  <TouchableOpacity
                    style={styles.setupLink}
                    onPress={() => openSetupUrl(selectedProvider.setupUrl)}
                  >
                    <Ionicons name="open-outline" size={16} color="#2196F3" />
                    <Text style={styles.setupLinkText}>
                      Open {selectedProvider.name} Setup
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Configuration Form */}
              <View style={styles.configForm}>
                <Text style={styles.formTitle}>Configuration</Text>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>API Key *</Text>
                  <TextInput
                    style={styles.textInput}
                    value={apiKey}
                    onChangeText={setApiKey}
                    placeholder="Enter your API key"
                    secureTextEntry={true}
                    autoCapitalize="none"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Endpoint URL (Optional)</Text>
                  <TextInput
                    style={styles.textInput}
                    value={endpoint}
                    onChangeText={setEndpoint}
                    placeholder="Custom endpoint URL"
                    autoCapitalize="none"
                  />
                  <Text style={styles.inputHelp}>
                    Leave empty to use default endpoint
                  </Text>
                </View>

                {selectedProvider && (
                  <View style={styles.endpointFormat}>
                    <Text style={styles.endpointTitle}>
                      Default Endpoint Format:
                    </Text>
                    <Text style={styles.endpointText}>
                      {
                        getProviderSetupInstructions(selectedProvider.id)
                          ?.endpointFormat
                      }
                    </Text>
                  </View>
                )}
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setShowSetupModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSaveConfiguration}
              >
                <Ionicons name="save" size={16} color="white" />
                <Text style={styles.saveButtonText}>Save Configuration</Text>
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  configuredBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E8",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  configuredText: {
    fontSize: 12,
    color: "#4CAF50",
    marginLeft: 4,
    fontWeight: "500",
  },
  statusSection: {
    padding: 20,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 10,
  },
  statusCard: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  statusContent: {
    alignItems: "center",
  },
  statusText: {
    fontSize: 16,
    color: "#333",
    marginTop: 10,
    textAlign: "center",
  },
  statusSubtext: {
    fontSize: 14,
    color: "#666",
    marginTop: 5,
    textAlign: "center",
  },
  testButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#2196F3",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 15,
  },
  testButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 5,
  },
  quickSetupButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#4CAF50",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 15,
  },
  quickSetupButtonText: {
    color: "white",
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 5,
  },
  providersSection: {
    flex: 1,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 5,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: "#666",
    marginBottom: 15,
  },
  providersList: {
    flex: 1,
  },
  providerCard: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  providerHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  providerIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 15,
  },
  providerInfo: {
    flex: 1,
  },
  providerName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 2,
  },
  providerDescription: {
    fontSize: 14,
    color: "#666",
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
    width: "90%",
    maxHeight: "80%",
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
  modalBody: {
    padding: 20,
    maxHeight: 400,
  },
  setupInstructions: {
    marginBottom: 20,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 10,
  },
  instructionStep: {
    fontSize: 14,
    color: "#666",
    marginBottom: 5,
    lineHeight: 20,
  },
  setupLink: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },
  setupLinkText: {
    fontSize: 14,
    color: "#2196F3",
    marginLeft: 5,
  },
  configForm: {
    marginTop: 20,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 15,
  },
  inputGroup: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#333",
    marginBottom: 5,
  },
  textInput: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: "#333",
  },
  inputHelp: {
    fontSize: 12,
    color: "#666",
    marginTop: 5,
  },
  endpointFormat: {
    backgroundColor: "#f9f9f9",
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
  },
  endpointTitle: {
    fontSize: 14,
    fontWeight: "500",
    color: "#333",
    marginBottom: 5,
  },
  endpointText: {
    fontSize: 12,
    color: "#666",
    fontFamily: "monospace",
  },
  modalFooter: {
    flexDirection: "row",
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "#eee",
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4CAF50",
    paddingVertical: 12,
    borderRadius: 8,
  },
  saveButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "500",
    marginLeft: 5,
  },
});

export default CloudAIConfigScreen;
