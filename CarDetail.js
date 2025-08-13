import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, Image, StyleSheet, ScrollView,
  TouchableOpacity, Animated, TextInput,
  Alert, ActivityIndicator, Dimensions, Modal
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Icon2 from 'react-native-vector-icons/FontAwesome5';
import { Picker } from '@react-native-picker/picker';


const { width, height } = Dimensions.get('window');

const CarDetail = ({ route, navigation }) => {
  const { carId } = route.params;
  const [carDetails, setCarDetails] = useState({
    name: '',
    brand: '',
    model: '',
    year: '',
    description: '',
    mainImage: '',
    gallery: [],
    available: false,
    tracker: false,
    trackerURL: '',
    trackerKey: '',
    price: '' 
  });
  const [showDescription, setShowDescription] = useState(true);
  const [isEditMode, setIsEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showTrackerKey, setShowTrackerKey] = useState(false);
  const [animation] = useState(new Animated.Value(1));
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState('');

  const API_URL = `https://car-rental-60102-default-rtdb.firebaseio.com/cars/${carId}.json`;

  const fetchCarDetails = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(API_URL);
      const data = await response.json();
      
  setCarDetails({
  name: data.name || '',
  brand: data.brand || '',
  model: data.model || '',
  year: data.year || '',
  description: data.description || '',
  mainImage: data.mainImage || '',
  gallery: data.gallery || [],
  available: data.available === 'Available' ? true : false,  // <-- yahan fix
  tracker: data.tracker || false,
  trackerURL: data.trackerURL || '',
  trackerKey: data.trackerKey || '',
  price: data.price || ''
});

    } catch (error) {
      console.error('Error fetching car details:', error);
      Alert.alert('Error', 'Failed to load car details');
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  useEffect(() => {
    fetchCarDetails();
  }, [fetchCarDetails]);
const pickImage = async (callback) => {
  let result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    quality: 0.7,
    base64: true,  
  });

  if (!result.cancelled) {
    const base64Data = `data:image/jpeg;base64,${result.base64}`;
    callback(base64Data);
  }
};


  const toggleView = useCallback((isDescription) => {
    Animated.timing(animation, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setShowDescription(isDescription);
      Animated.timing(animation, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });
  }, [animation]);

  const validateForm = () => {
    if (!carDetails.name || !carDetails.brand || !carDetails.model || !carDetails.year) {
      Alert.alert('Error', 'Please fill all required fields');
      return false;
    }
    if (carDetails.tracker && (!carDetails.trackerURL || !carDetails.trackerKey)) {
      Alert.alert('Error', 'Please provide both tracker URL and API Key when tracker is enabled');
      return false;
    }
    return true;
  };

  const handleUpdate = useCallback(async () => {
    if (!validateForm()) return;
    
    try {
      setLoading(true);
      
      const updatedData = {
        name: carDetails.name,
        brand: carDetails.brand,
        model: carDetails.model,
        year: carDetails.year,
        description: carDetails.description,
        mainImage: carDetails.mainImage,
        gallery: carDetails.gallery.filter(img => img.trim() !== ''),
        available: carDetails.available ? 'Available' : 'Not Available',
        tracker: carDetails.tracker,
        trackerURL: carDetails.tracker ? carDetails.trackerURL : '',
        trackerKey: carDetails.tracker ? carDetails.trackerKey : '',
          price: carDetails.price || ''
      };

     const response = await fetch(API_URL, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(updatedData)
});


      if (response.ok) {
        Alert.alert('Success', 'Car details updated successfully!');
        await fetchCarDetails();
        setIsEditMode(false);
      } else {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    } catch (error) {
      console.error('Error updating car:', error);
      Alert.alert('Error', 'Failed to update car details. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [API_URL, carDetails, fetchCarDetails]);

  const handleDelete = useCallback(async () => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete this car?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          onPress: async () => {
            try {
              setLoading(true);
              const response = await fetch(API_URL, { method: 'DELETE' });
              if (response.ok) {
                Alert.alert('Success', 'Car deleted successfully!');
                navigation.goBack();
              } else {
                throw new Error('Delete failed');
              }
            } catch (error) {
              console.error('Error deleting car:', error);
              Alert.alert('Error', 'Failed to delete car');
            } finally {
              setLoading(false);
            }
          }, 
          style: 'destructive' 
        }
      ]
    );
  }, [API_URL, navigation]);

  const updateGalleryImage = useCallback((index, newUrl) => {
    setCarDetails(prev => {
      const newGallery = [...prev.gallery];
      newGallery[index] = newUrl;
      return { ...prev, gallery: newGallery };
    });
  }, []);

  const addNewImage = useCallback(() => {
    setCarDetails(prev => ({
      ...prev,
      gallery: [...prev.gallery, '']
    }));
  }, []);

  const removeImage = useCallback((index) => {
    setCarDetails(prev => ({
      ...prev,
      gallery: prev.gallery.filter((_, i) => i !== index)
    }));
  }, []);

  const openImageModal = (imageUrl) => {
    if (imageUrl) {
      setSelectedImage(imageUrl);
      setImageModalVisible(true);
    }
  };

  const closeImageModal = () => {
    setImageModalVisible(false);
    setSelectedImage('');
  };

  if (loading && !carDetails.name) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6a11cb" />
      </View>
    );
  }

  if (!carDetails.name) {
    return (
      <View style={styles.errorContainer}>
        <Icon2 name="car-crash" size={50} color="#ff4757" />
        <Text style={styles.errorText}>Failed to load car details</Text>
        <TouchableOpacity 
          style={styles.retryButton}
          onPress={fetchCarDetails}
        >
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#6a11cb" />
        </View>
      )}
      
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.imageSection}>
         {isEditMode && (
  <TouchableOpacity
    style={styles.addImageButton}
    onPress={() => {
      pickImage((uri) => {
        setCarDetails(prev => ({ ...prev, mainImage: uri }));
      });
    }}
  >
    <Text style={{ color: '#fff' }}>Pick Main Image</Text>
  </TouchableOpacity>
)}

          <TouchableOpacity onPress={() => openImageModal(carDetails.mainImage)}>
  <Image 
    source={{ uri: carDetails.mainImage }}
    style={styles.carImage}
    resizeMode="contain"
  />
</TouchableOpacity>

        </View>

        <View style={styles.detailsCard}>
          {isEditMode ? (
            <>
              <Text style={styles.inputLabel}>Car Name</Text>
              <TextInput
                style={styles.input}
                value={carDetails.name}
                onChangeText={(text) => setCarDetails(prev => ({...prev, name: text}))}
                placeholder="Car Name"
              />

              <Text style={styles.inputLabel}>Brand</Text>
              <TextInput
                style={styles.input}
                value={carDetails.brand}
                onChangeText={(text) => setCarDetails(prev => ({...prev, brand: text}))}
                placeholder="Brand"
              />

              <Text style={styles.inputLabel}>Model</Text>
              <TextInput
                style={styles.input}
                value={carDetails.model}
                onChangeText={(text) => setCarDetails(prev => ({...prev, model: text}))}
                placeholder="Model"
              />

              <Text style={styles.inputLabel}>Year</Text>
              <TextInput
                style={styles.input}
                value={String(carDetails.year)}
                keyboardType="numeric"
                onChangeText={(text) => setCarDetails(prev => ({...prev, year: text}))}
                placeholder="Year"
              />
            <Text style={styles.inputLabel}>Price (per day)</Text>
<TextInput
  style={styles.input}
  keyboardType="numeric"
  value={String(carDetails.price)}
  onChangeText={(text) => setCarDetails(prev => ({...prev, price: text}))}
  placeholder="Enter price amount"
/>



              <Text style={styles.inputLabel}>Availability</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={carDetails.available ? 'yes' : 'no'}
                  onValueChange={(value) =>
                    setCarDetails(prev => ({...prev, available: value === 'yes'}))
                  }
                >
                  <Picker.Item label="Available" value="yes" />
                  <Picker.Item label="Not Available" value="no" />
                </Picker>
              </View>

              <Text style={styles.inputLabel}>Tracker Installed</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={carDetails.tracker ? 'yes' : 'no'}
                  onValueChange={(value) =>
                    setCarDetails(prev => ({
                      ...prev,
                      tracker: value === 'yes',
                      trackerURL: value === 'yes' ? prev.trackerURL || '' : '',
                      trackerKey: value === 'yes' ? prev.trackerKey || '' : ''
                    }))
                  }
                >
                  <Picker.Item label="Yes" value="yes" />
                  <Picker.Item label="No" value="no" />
                </Picker>
              </View>

              {carDetails.tracker && (
                <>
                  <Text style={styles.inputLabel}>Tracker API URL</Text>
                  <TextInput
                    style={styles.input}
                    value={carDetails.trackerURL}
                    onChangeText={(text) =>
                      setCarDetails(prev => ({...prev, trackerURL: text}))
                    }
                    placeholder="Enter tracker API URL"
                  />

                  <Text style={styles.inputLabel}>Tracker API Key</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
  <TextInput
    style={[styles.input, { flex: 1 }]}
    value={carDetails.trackerKey}
    onChangeText={(text) =>
      setCarDetails(prev => ({...prev, trackerKey: text}))
    }
    placeholder="Enter tracker API Key"
    secureTextEntry={!showTrackerKey}
  />
  <TouchableOpacity
    onPress={() => setShowTrackerKey(prev => !prev)}
    style={{ padding: 8 }}
  >
    <Icon
      name={showTrackerKey ? 'visibility' : 'visibility-off'}
      size={24}
      color="#333"
    />
  </TouchableOpacity>
</View>

                </>
              )}
            </>
          ) : (
            <>
              <Text style={styles.carName}>{carDetails.name}</Text>
              <Text style={styles.carModel}>{carDetails.brand} {carDetails.model}</Text>
              <Text style={styles.carDetail}>
  Price: {carDetails.price ? `Rs. ${carDetails.price}` : 'Not specified'}
</Text>


              <Text style={styles.carDetail}>Year: {carDetails.year}</Text>
              <Text style={styles.carDetail}>
                Availability: {carDetails.available ? 'Available' : 'Not Available'}
              </Text>
              <Text style={styles.carDetail}>
                Tracker: {carDetails.tracker ? 'Installed' : 'Not Installed'}
              </Text>
              {carDetails.tracker && carDetails.trackerURL && (
                <>
                  <Text style={styles.carDetail}>Tracker URL: {carDetails.trackerURL}</Text>
                  <Text style={styles.carDetail}>API Key: •••••••••••</Text>
                </>
              )}
            </>
          )}
        </View>

        <View style={styles.toggleContainer}>
          <TouchableOpacity 
            onPress={() => toggleView(true)} 
            style={[styles.toggleButton, showDescription && styles.activeToggleButton]}
          >
            <Text style={[styles.toggleButtonText, showDescription && styles.activeToggleButtonText]}>
              Description
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => toggleView(false)} 
            style={[styles.toggleButton, !showDescription && styles.activeToggleButton]}
          >
            <Text style={[styles.toggleButtonText, !showDescription && styles.activeToggleButtonText]}>
              Gallery
            </Text>
          </TouchableOpacity>
        </View>

        <Animated.View style={[styles.animatedContent, { opacity: animation }]}>
          {showDescription ? (
            isEditMode ? (
              <>
                <Text style={styles.inputLabel}>Description</Text>
                <TextInput
                  multiline
                  style={[styles.input, styles.descriptionInput]}
                  value={carDetails.description}
                  onChangeText={(text) => setCarDetails(prev => ({...prev, description: text}))}
                  placeholder="Enter car description"
                />
              </>
            ) : (
              <Text style={styles.carDescription}>{carDetails.description}</Text>
            )
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {carDetails.gallery?.map((img, i) => (
                <View key={i} style={styles.galleryItem}>
                 {isEditMode && (
  <>
    <TouchableOpacity
      style={styles.addImageButton}
      onPress={() => {
        pickImage((uri) => {
          updateGalleryImage(i, uri);
        });
      }}
    >
      <Text style={{ color: '#fff' }}>Pick Image</Text>
    </TouchableOpacity>
    <TouchableOpacity 
      onPress={() => removeImage(i)} 
      style={styles.deleteImageButton}
    >
      <Icon name="delete" size={20} color="#fff" />
    </TouchableOpacity>
  </>
)}

                  <TouchableOpacity onPress={() => openImageModal(img)}>
                    <Image 
                      source={{ uri: img || 'https://via.placeholder.com/150' }} 
                      style={styles.galleryImage} 
                    />
                  </TouchableOpacity>
                </View>
              ))}
              {isEditMode && (
                <TouchableOpacity 
  onPress={addNewImage} 
  style={styles.addImageButton}
>
  <Icon name="add" size={24} color="#fff" />
</TouchableOpacity>

              )}
            </ScrollView>
          )}
        </Animated.View>
      </ScrollView>

      {/* Image Modal */}
      <Modal
        visible={imageModalVisible}
        transparent={true}
        onRequestClose={closeImageModal}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity 
            style={styles.modalCloseButton}
            onPress={closeImageModal}
          >
            <Icon name="close" size={30} color="#fff" />
          </TouchableOpacity>
          <Image 
            source={{ uri: selectedImage || 'https://via.placeholder.com/300' }} 
            style={styles.modalImage}
            resizeMode="contain"
          />
        </View>
      </Modal>

      <View style={styles.actionButtons}>
        {isEditMode ? (
          <>
            <TouchableOpacity 
              onPress={() => setIsEditMode(false)} 
              style={[styles.button, styles.cancelButton]}
            >
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={handleUpdate} 
              style={[styles.button, styles.saveButton]}
              disabled={loading}
            >
              <Text style={styles.buttonText}>Save</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity 
              onPress={() => setIsEditMode(true)} 
              style={[styles.button, styles.editButton]}
            >
              <Text style={styles.buttonText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={handleDelete} 
              style={[styles.button, styles.deleteButton]}
            >
              <Text style={styles.buttonText}>Delete</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollContainer: {
    paddingBottom: 80,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: '#333',
    marginVertical: 20,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#6a11cb',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  imageSection: {
    marginBottom: 15,
    paddingHorizontal: 15,
  },
  carImage: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    marginTop: 10,
  },
  detailsCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginHorizontal: 15,
    marginBottom: 15,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  carName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333',
    marginBottom: 5,
  },
  carModel: {
    fontSize: 18,
    color: '#555',
    marginBottom: 10,
  },
  carDetail: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  carDescription: {
    fontSize: 16,
    lineHeight: 24,
    color: '#555',
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 15,
    marginBottom: 15,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 5,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeToggleButton: {
    backgroundColor: '#6a11cb',
  },
  toggleButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6a11cb',
  },
  activeToggleButtonText: {
    color: '#fff',
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#555',
    marginBottom: 5,
  },
  descriptionInput: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginBottom: 15,
    overflow: 'hidden',
  },
  animatedContent: {
    marginHorizontal: 15,
  },
  galleryItem: {
    marginRight: 15,
    width: 200,
  },
  galleryImage: {
    width: 200,
    height: 150,
    borderRadius: 8,
  },
  galleryInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  addImageButton: {
    width: 60,
    height: 60,
    backgroundColor: '#6a11cb',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginRight: 15,
  },
  deleteImageButton: {
    position: 'absolute',
    right: 5,
    top: 5,
    backgroundColor: '#dc3545',
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  actionButtons: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingVertical: 10,
    paddingHorizontal: 15,
  },
  button: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  editButton: {
    backgroundColor: '#6a11cb',
  },
  deleteButton: {
    backgroundColor: '#dc3545',
  },
  saveButton: {
    backgroundColor: '#28a745',
  },
  cancelButton: {
    backgroundColor: '#6c757d',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalImage: {
    width: '100%',
    height: '80%',
  },
  modalCloseButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 5,
  },
});

export default CarDetail;