import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  Image, 
  Modal, 
  TextInput, 
  Alert, 
  ActivityIndicator, 
  ScrollView, 
  StatusBar,
  Platform
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { FontAwesome5 } from '@expo/vector-icons';
import axios from 'axios';

const DRIVERS_API = 'https://car-rental-60102-default-rtdb.firebaseio.com/drivers.json';

export default function DriverScreen() {
  const [drivers, setDrivers] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentDriverId, setCurrentDriverId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewModalVisible, setViewModalVisible] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

 
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    contact: '',
    age: '',
    idCardBase64: '',
    driverPicBase64: '',
    licensePicBase64: ''
  });

  // Fetch drivers from Firebase
  const fetchDrivers = async () => {
    try {
      setLoading(true);
      const response = await axios.get(DRIVERS_API);
      
      if (response.data) {
        // Convert Firebase object to array
        const driversArray = Object.keys(response.data).map(key => ({
          id: key,
          ...response.data[key]
        }));
        setDrivers(driversArray);
      } else {
        setDrivers([]);
      }
    } catch (error) {
      console.error('Error fetching drivers:', error);
      Alert.alert('Error', 'Failed to load drivers');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    // Request image permissions and load data
    (async () => {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission required', 'We need camera roll permissions to select images');
        }
      }
      fetchDrivers();
    })();
  }, []);

  const selectImage = async (field) => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets?.[0]?.base64) {
        const base64Data = `data:image/jpeg;base64,${result.assets[0].base64}`;
        setFormData(prev => ({ ...prev, [field]: base64Data }));
      }
    } catch (error) {
      console.error('Image selection error:', error);
      Alert.alert("Error", "Failed to select image");
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      address: '',
      contact: '',
      age: '',
      idCardBase64: '',
      driverPicBase64: '',
      licensePicBase64: ''
    });
    setCurrentDriverId(null);
    setEditMode(false);
  };

  const handleSubmit = async () => {
    // Validate required fields
    if (!formData.name || !formData.address || !formData.contact || !formData.age) {
      Alert.alert("Error", "Please fill all required fields");
      return;
    }

    setLoading(true);
    try {
      if (editMode) {
        // Update existing driver
        await axios.patch(
          `https://car-rental-60102-default-rtdb.firebaseio.com/drivers/${currentDriverId}.json`,
          formData
        );
        Alert.alert("Success", "Driver updated successfully");
      } else {
        // Add new driver
        await axios.post(DRIVERS_API, formData);
        Alert.alert("Success", "Driver added successfully");
      }
      
      setModalVisible(false);
      resetForm();
      fetchDrivers(); // Refresh the list
    } catch (error) {
      console.error("Database error:", error);
      Alert.alert("Error", "Failed to save driver data");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (driverId) => {
    Alert.alert(
      "Confirm Delete",
      "Are you sure you want to delete this driver?",
      [
        { text: "Cancel" },
        {
          text: "Delete",
          onPress: async () => {
            try {
              await axios.delete(
                `https://car-rental-60102-default-rtdb.firebaseio.com/drivers/${driverId}.json`
              );
              Alert.alert("Success", "Driver deleted successfully");
              fetchDrivers();
            } catch (error) {
              console.error("Delete error:", error);
              Alert.alert("Error", "Failed to delete driver");
            }
          },
        },
      ]
    );
  };

  const openEditModal = (driver) => {
    setFormData({
      name: driver.name,
      address: driver.address,
      contact: driver.contact,
      age: driver.age,
      idCardBase64: driver.idCardBase64 || '',
      driverPicBase64: driver.driverPicBase64 || '',
      licensePicBase64: driver.licensePicBase64 || ''
    });
    setCurrentDriverId(driver.id);
    setEditMode(true);
    setModalVisible(true);
  };

  const refreshData = () => {
    setRefreshing(true);
    fetchDrivers();
  };

  const renderDriverItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.driverCard}
      onPress={() => {
        setSelectedDriver(item);
        setViewModalVisible(true);
      }}
    >
      <View style={styles.driverContent}>
        {item.driverPicBase64 ? (
          <Image 
            source={{ uri: item.driverPicBase64 }} 
            style={styles.driverAvatar}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <FontAwesome5 name="user" size={24} color="#fff" />
          </View>
        )}
        
        <View style={styles.driverInfo}>
          <Text style={styles.driverName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.driverContact}>
            <FontAwesome5 name="phone-alt" size={12} color="#5D9CEC" /> {item.contact}
          </Text>
          <Text style={styles.driverAge}>
            <FontAwesome5 name="birthday-cake" size={12} color="#5D9CEC" /> {item.age} years
          </Text>
        </View>
      </View>
      
      <View style={styles.driverActions}>
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={(e) => {
            e.stopPropagation();
            openEditModal(item);
          }}
        >
          <FontAwesome5 name="pen" size={16} color="#4CAF50" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.actionButton, styles.deleteButton]}
          onPress={(e) => {
            e.stopPropagation();
            handleDelete(item.id);
          }}
        >
          <FontAwesome5 name="trash-alt" size={16} color="#FF5252" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#2C3E50" barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Drivers Management</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setModalVisible(true)}
        >
          <FontAwesome5 name="plus" size={16} color="#fff" />
          <Text style={styles.addButtonText}>Add Driver</Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3498DB" />
          <Text style={styles.loadingText}>Loading drivers...</Text>
        </View>
      ) : drivers.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <FontAwesome5 name="user-friends" size={50} color="#BDC3C7" />
          </View>
          <Text style={styles.emptyText}>No drivers found</Text>
          <TouchableOpacity
            style={[styles.addButton, styles.emptyAddButton]}
            onPress={() => setModalVisible(true)}
          >
            <FontAwesome5 name="plus" size={16} color="#fff" />
            <Text style={styles.addButtonText}>Add First Driver</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={drivers}
          renderItem={renderDriverItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          refreshing={refreshing}
          onRefresh={refreshData}
        />
      )}

      {/* Add/Edit Modal */}
      <Modal
        animationType="slide"
        transparent={false}
        visible={modalVisible}
        onRequestClose={() => {
          setModalVisible(false);
          resetForm();
        }}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editMode ? 'Edit Driver' : 'Add New Driver'}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setModalVisible(false);
                resetForm();
              }}
            >
              <FontAwesome5 name="times" size={24} color="#fff" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.formContainer}>
            {/* Form Fields */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Full Name*</Text>
              <TextInput
                style={styles.input}
                placeholder="John Doe"
                value={formData.name}
                onChangeText={(text) => setFormData({...formData, name: text})}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Address*</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Enter full address"
                value={formData.address}
                onChangeText={(text) => setFormData({...formData, address: text})}
                multiline
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Contact Number*</Text>
              <TextInput
                style={styles.input}
                placeholder="+1234567890"
                value={formData.contact}
                onChangeText={(text) => setFormData({...formData, contact: text})}
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Age*</Text>
              <TextInput
                style={styles.input}
                placeholder="30"
                value={formData.age}
                onChangeText={(text) => setFormData({...formData, age: text})}
                keyboardType="numeric"
              />
            </View>

            {/* Photo Upload */}
            <View style={styles.uploadSection}>
              <Text style={styles.sectionTitle}>Driver Photo</Text>
              <TouchableOpacity
                style={styles.uploadButton}
                onPress={() => selectImage('driverPicBase64')}
              >
                <FontAwesome5 name="camera" size={18} color="#3498DB" />
                <Text style={styles.uploadButtonText}>
                  {formData.driverPicBase64 ? 'Change Photo' : 'Select Photo'}
                </Text>
              </TouchableOpacity>
              {formData.driverPicBase64 && (
                <Image 
                  source={{ uri: formData.driverPicBase64 }} 
                  style={styles.previewImage} 
                  resizeMode="cover"
                />
              )}
            </View>

            {/* ID Card Upload */}
            <View style={styles.uploadSection}>
              <Text style={styles.sectionTitle}>ID Card</Text>
              <TouchableOpacity
                style={styles.uploadButton}
                onPress={() => selectImage('idCardBase64')}
              >
                <FontAwesome5 name="id-card" size={18} color="#3498DB" />
                <Text style={styles.uploadButtonText}>
                  {formData.idCardBase64 ? 'Change ID Card' : 'Select ID Card'}
                </Text>
              </TouchableOpacity>
              {formData.idCardBase64 && (
                <Image 
                  source={{ uri: formData.idCardBase64 }} 
                  style={styles.previewImage} 
                  resizeMode="contain"
                />
              )}
            </View>

            {/* License Upload */}
            <View style={styles.uploadSection}>
              <Text style={styles.sectionTitle}>Driver License</Text>
              <TouchableOpacity
                style={styles.uploadButton}
                onPress={() => selectImage('licensePicBase64')}
              >
                <FontAwesome5 name="id-card" size={18} color="#3498DB" />
                <Text style={styles.uploadButtonText}>
                  {formData.licensePicBase64 ? 'Change License' : 'Select License'}
                </Text>
              </TouchableOpacity>
              {formData.licensePicBase64 && (
                <Image 
                  source={{ uri: formData.licensePicBase64 }} 
                  style={styles.previewImage} 
                  resizeMode="contain"
                />
              )}
            </View>

            {/* Form Actions */}
            <View style={styles.formActions}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={() => {
                  setModalVisible(false);
                  resetForm();
                }}
              >
                <Text style={styles.buttonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.submitButton]}
                onPress={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonText}>
                    {editMode ? 'Update' : 'Save'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* View Driver Modal */}
      <Modal
        animationType="slide"
        transparent={false}
        visible={viewModalVisible}
        onRequestClose={() => setViewModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Driver Details</Text>
            <TouchableOpacity onPress={() => setViewModalVisible(false)}>
              <FontAwesome5 name="times" size={24} color="#fff" />
            </TouchableOpacity>
          </View>

          {selectedDriver && (
            <ScrollView style={styles.detailsContainer}>
              <View style={styles.driverHeader}>
                {selectedDriver.driverPicBase64 ? (
                  <Image 
                    source={{ uri: selectedDriver.driverPicBase64 }} 
                    style={styles.detailAvatar}
                  />
                ) : (
                  <View style={styles.detailAvatarPlaceholder}>
                    <FontAwesome5 name="user" size={40} color="#fff" />
                  </View>
                )}
                <Text style={styles.detailName}>{selectedDriver.name}</Text>
                <Text style={styles.detailContact}>
                  <FontAwesome5 name="phone-alt" size={14} color="#5D9CEC" /> {selectedDriver.contact}
                </Text>
              </View>

              <View style={styles.detailSection}>
                <View style={styles.detailRow}>
                  <FontAwesome5 name="birthday-cake" size={16} color="#7F8C8D" />
                  <Text style={styles.detailLabel}>Age:</Text>
                  <Text style={styles.detailValue}>{selectedDriver.age} years</Text>
                </View>

                <View style={styles.detailRow}>
                  <FontAwesome5 name="map-marker-alt" size={16} color="#7F8C8D" />
                  <Text style={styles.detailLabel}>Address:</Text>
                  <Text style={styles.detailValue}>{selectedDriver.address}</Text>
                </View>
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.sectionTitle}>ID Card</Text>
                {selectedDriver.idCardBase64 ? (
                  <Image 
                    source={{ uri: selectedDriver.idCardBase64 }} 
                    style={styles.idCardImage}
                    resizeMode="contain"
                  />
                ) : (
                  <View style={styles.noIdContainer}>
                    <FontAwesome5 name="id-card" size={30} color="#BDC3C7" />
                    <Text style={styles.noIdText}>No ID card uploaded</Text>
                  </View>
                )}
              </View>

              <View style={styles.detailSection}>
                <Text style={styles.sectionTitle}>Driver License</Text>
                {selectedDriver.licensePicBase64 ? (
                  <Image 
                    source={{ uri: selectedDriver.licensePicBase64 }} 
                    style={styles.idCardImage}
                    resizeMode="contain"
                  />
                ) : (
                  <View style={styles.noIdContainer}>
                    <FontAwesome5 name="id-card" size={30} color="#BDC3C7" />
                    <Text style={styles.noIdText}>No license uploaded</Text>
                  </View>
                )}
              </View>
            </ScrollView>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#2C3E50',
    elevation: 3,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3498DB',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    elevation: 2,
  },
  addButtonText: {
    color: '#fff',
    marginLeft: 8,
    fontWeight: '500',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    color: '#7F8C8D',
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyIcon: {
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 18,
    color: '#7F8C8D',
    marginBottom: 20,
  },
  emptyAddButton: {
    paddingHorizontal: 24,
  },
  listContainer: {
    padding: 16,
  },
  driverCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  driverContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  driverAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
  },
  avatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#3498DB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  driverInfo: {
    flex: 1,
  },
  driverName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 4,
  },
  driverContact: {
    fontSize: 14,
    color: '#7F8C8D',
    marginBottom: 4,
  },
  driverAge: {
    fontSize: 14,
    color: '#7F8C8D',
  },
  driverActions: {
    flexDirection: 'row',
    marginLeft: 8,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ECF0F1',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  deleteButton: {
    backgroundColor: '#FFEBEE',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#2C3E50',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  formContainer: {
    padding: 16,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    color: '#7F8C8D',
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: '#D5DBDB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
    color: '#2C3E50',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  uploadSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 12,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3498DB',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#fff',
  },
  uploadButtonText: {
    marginLeft: 10,
    color: '#3498DB',
    fontWeight: '500',
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#D5DBDB',
    backgroundColor: '#f9f9f9',
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  button: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#ECF0F1',
    marginRight: 10,
  },
  submitButton: {
    backgroundColor: '#3498DB',
    marginLeft: 10,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '500',
    fontSize: 16,
  },
  detailsContainer: {
    padding: 16,
  },
  driverHeader: {
    alignItems: 'center',
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#ECF0F1',
  },
  detailAvatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 16,
  },
  detailAvatarPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#3498DB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  detailName: {
    fontSize: 22,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 8,
  },
  detailContact: {
    fontSize: 16,
    color: '#7F8C8D',
  },
  detailSection: {
    marginBottom: 24,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 14,
    color: '#7F8C8D',
    marginLeft: 8,
    marginRight: 4,
  },
  detailValue: {
    fontSize: 16,
    color: '#2C3E50',
    flex: 1,
  },
  idCardImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D5DBDB',
    backgroundColor: '#f9f9f9',
  },
  noIdContainer: {
    alignItems: 'center',
    padding: 20,
    borderWidth: 1,
    borderColor: '#D5DBDB',
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
  },
  noIdText: {
    fontSize: 14,
    color: '#95A5A6',
    marginTop: 8,
  },
});