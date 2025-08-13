import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  Image,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Modal,
  FlatList,
  ActivityIndicator,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from 'expo-file-system';
import { Ionicons } from "@expo/vector-icons";

const Field = ({ label, value, onPress }) => (
  <TouchableOpacity style={styles.field} onPress={onPress} activeOpacity={0.8}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <Text style={[styles.fieldValue, !value && { color: "#aaa" }]}>
      {value || `Select ${label}`}
    </Text>
  </TouchableOpacity>
);

/* ---------- constants ---------- */
const primary = "#1e3a8a";
const secondary = "#3b82f6";
const OPTIONS = {
  year: Array.from({ length: 30 }, (_, i) => (2023 - i).toString()),
  price: Array.from({ length: 8 }, (_, i) => ((i + 1) * 1000 + 2000).toString()),
  color: ["Red", "Blue", "Black", "White", "Silver", "Gray", "Green"],
  transmission: ["Auto", "Manual", "Hybrid"],
  seats: ["2", "4", "5", "6", "7"],
  rating: ["1", "2", "3", "4", "5"],
  availability: ["Available", "Not Available"],
  hasTracker: ["Yes", "No"],
};

const AddCategoryScreen = () => {
  /* ---------- state ---------- */
  const [carName, setCarName] = useState("");
  const [carModel, setCarModel] = useState("");
  const [carYear, setCarYear] = useState("");
  const [carPrice, setCarPrice] = useState("");
  const [carColor, setCarColor] = useState("");
  const [brandName, setbrandName] = useState("");
  const [carDescription, setCarDescription] = useState("");
  const [carImages, setCarImages] = useState([null, null, null, null]);
  const [carTransmission, setCarTransmission] = useState("");
  const [carSeats, setCarSeats] = useState("");
  const [carRating, setCarRating] = useState("");
  const [carAvailability, setCarAvailability] = useState("");
  const [carFuelAverage, setCarFuelAverage] = useState("");
  const [hasTracker, setHasTracker] = useState("");
  const [trackerAPI, setTrackerAPI] = useState("");
  const [trackerAPIKey, setTrackerAPIKey] = useState("");

  const [modalVisible, setModalVisible] = useState(false);
  const [modalType, setModalType] = useState("");
  const [reviewVisible, setReviewVisible] = useState(false);
  const [posting, setPosting] = useState(false);

  /* ---------- helpers ---------- */
  const allFilled = () =>
    [
      carName,
      carModel,
      carYear,
      carPrice,
      carColor,
      brandName,
      carDescription,
      carTransmission,
      carSeats,
      carRating,
      carAvailability,
      carFuelAverage,
      hasTracker,
    ].every(Boolean) && 
    carImages.every(Boolean) &&
    (hasTracker === "No" || (hasTracker === "Yes" && trackerAPI && trackerAPIKey));

  const pickImage = useCallback(async (index) => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted)
        return Alert.alert("Permission denied", "Allow gallery access first");
      Alert.alert(
        "Select Image",
        "Choose an option",
        [
          {
            text: "Camera",
            onPress: async () => {
              const cameraPerm = await ImagePicker.requestCameraPermissionsAsync();
              if (!cameraPerm.granted) {
                Alert.alert("Permission denied", "Allow camera access first");
                return;
              }
              const result = await ImagePicker.launchCameraAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                quality: 0.8,
                allowsEditing: true,
                aspect: [4, 3],
              });
              if (!result.canceled) {
                setCarImages(prev => {
                  const next = [...prev];
                  next[index] = result.assets[0].uri;
                  return next;
                });
              }
            }
          },
          {
            text: "Gallery",
            onPress: async () => {
              const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                quality: 0.8,
                allowsEditing: true,
                aspect: [4, 3],
              });
              if (!result.canceled) {
                setCarImages(prev => {
                  const next = [...prev];
                  next[index] = result.assets[0].uri;
                  return next;
                });
              }
            }
          },
          {
            text: "Cancel",
            style: "cancel"
          }
        ],
        { cancelable: true }
      );
    } catch (err) {
      Alert.alert("Error", err.message);
    }
  }, []);

  const handleSelect = (val) => {
    ({
      year: setCarYear,
      price: setCarPrice,
      color: setCarColor,
      transmission: setCarTransmission,
      seats: setCarSeats,
      rating: setCarRating,
      availability: setCarAvailability,
      hasTracker: setHasTracker,
    }[modalType]?.(val));
    setModalVisible(false);
  };

  /* ---------- submit ---------- */
  const handleAddCar = async () => {
    if (!allFilled()) return;
    setPosting(true);
    
    try {
      // Convert images to base64
      const imagePromises = carImages.map(async (uri) => {
        if (!uri) return null;
        const base64 = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        return `data:image/jpeg;base64,${base64}`;
      });
      
      const imageData = await Promise.all(imagePromises);
      
      const data = {
        name: carName,
        model: carModel,
        year: carYear,
        price: carPrice,
        color: carColor,
        brand: brandName,
        description: carDescription,
        mainImage: imageData[0],
        gallery: imageData.slice(1),
        transmission: carTransmission,
        seats: carSeats,
        rating: carRating,
        availability: carAvailability,
        fuelAverage: carFuelAverage,
        hasTracker,
        ...(hasTracker === "Yes" && { 
          trackerAPI,
          trackerAPIKey 
        }),
      };
      
      const r = await fetch(
        "https://car-rental-60102-default-rtdb.firebaseio.com/cars.json",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      );
      
      if (!r.ok) throw new Error("Failed to add");
      Alert.alert("Success", "Car added successfully!");
      setReviewVisible(false);
      // Reset form
      setCarName("");
      setCarModel("");
      setCarYear("");
      setCarPrice("");
      setCarColor("");
      setbrandName("");
      setCarDescription("");
      setCarImages([null, null, null, null]);
      setCarTransmission("");
      setCarSeats("");
      setCarRating("");
      setCarAvailability("");
      setCarFuelAverage("");
      setHasTracker("");
      setTrackerAPI("");
      setTrackerAPIKey("");
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setPosting(false);
    }
  };

  /* ---------- UI ---------- */
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Add New Car</Text>

      <TextInput
        placeholder="Car Name"
        style={styles.input}
        value={carName}
        onChangeText={setCarName}
      />
      <TextInput
        placeholder="Model"
        style={styles.input}
        value={carModel}
        onChangeText={setCarModel}
      />
      <Field
        label="Year"
        value={carYear}
        onPress={() => {
          setModalType("year");
          setModalVisible(true);
        }}
      />
      <Field
        label="Price"
        value={carPrice}
        onPress={() => {
          setModalType("price");
          setModalVisible(true);
        }}
      />
      <Field
        label="Color"
        value={carColor}
        onPress={() => {
          setModalType("color");
          setModalVisible(true);
        }}
      />
      
      <TextInput
        placeholder="Brand Name"
        style={styles.input}
        value={brandName}
        onChangeText={setbrandName}
      />
      <TextInput
        multiline
        placeholder="Description"
        style={[styles.input, { height: 100 }]}
        value={carDescription}
        onChangeText={setCarDescription}
      />

      {/* images */}
      <View style={styles.imageSection}>
        <Text style={styles.sectionTitle}>Upload Images</Text>
        <View style={styles.imageRow}>
          {carImages.map((uri, i) => (
            <TouchableOpacity
              key={i}
              style={styles.imagePicker}
              onPress={() => pickImage(i)}
            >
              {uri ? (
                <>
                  <Image source={{ uri }} style={styles.image} />
                  <View style={styles.overlay}>
                    <Ionicons name="checkmark-circle" size={24} color="white" />
                  </View>
                </>
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Ionicons name="camera" size={24} color={primary} />
                  <Text style={styles.imageText}>Image {i + 1}</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* dropdowns */}
      <Field
        label="Transmission"
        value={carTransmission}
        onPress={() => {
          setModalType("transmission");
          setModalVisible(true);
        }}
      />
      <Field
        label="Seats"
        value={carSeats}
        onPress={() => {
          setModalType("seats");
          setModalVisible(true);
        }}
      />
      <Field
        label="Rating"
        value={carRating}
        onPress={() => {
          setModalType("rating");
          setModalVisible(true);
        }}
      />
      <Field
        label="Availability"
        value={carAvailability}
        onPress={() => {
          setModalType("availability");
          setModalVisible(true);
        }}
      />
      <Field
        label="Has Tracker"
        value={hasTracker}
        onPress={() => {
          setModalType("hasTracker");
          setModalVisible(true);
        }}
      />
      
      {hasTracker === "Yes" && (
        <>
          <TextInput
            placeholder="Tracker API URL"
            style={styles.input}
            value={trackerAPI}
            onChangeText={setTrackerAPI}
          />
          <TextInput
            placeholder="Tracker API Key"
            style={styles.input}
            value={trackerAPIKey}
            onChangeText={setTrackerAPIKey}
            secureTextEntry
          />
        </>
      )}
      
      <TextInput
        placeholder="Fuel Average (km/l)"
        style={styles.input}
        value={carFuelAverage}
        onChangeText={setCarFuelAverage}
        keyboardType="numeric"
      />

      <TouchableOpacity
        style={[styles.btn, { opacity: allFilled() ? 1 : 0.5 }]}
        disabled={!allFilled()}
        onPress={() => setReviewVisible(true)}
      >
        <Text style={styles.btnText}>Review & Add</Text>
      </TouchableOpacity>

      {/* selection modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Select {modalType}</Text>
            <FlatList
              data={OPTIONS[modalType] || []}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity 
                  style={styles.optionContainer}
                  onPress={() => handleSelect(item)}
                >
                  <Text style={styles.option}>{item}</Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity 
              style={styles.cancelBtn}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* review modal */}
      <Modal visible={reviewVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.reviewBox}>
            <Text style={styles.modalTitle}>Review Details</Text>
            <ScrollView style={styles.reviewContent}>
              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>Name:</Text>
                <Text style={styles.reviewValue}>{carName}</Text>
              </View>
              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>Model:</Text>
                <Text style={styles.reviewValue}>{carModel}</Text>
              </View>
              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>Brand Name:</Text>
                <Text style={styles.reviewValue}>{brandName}</Text>
              </View>
              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>Year:</Text>
                <Text style={styles.reviewValue}>{carYear}</Text>
              </View>
              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>Price:</Text>
                <Text style={styles.reviewValue}>${carPrice}</Text>
              </View>
              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>Color:</Text>
                <Text style={styles.reviewValue}>{carColor}</Text>
              </View>
              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>Transmission:</Text>
                <Text style={styles.reviewValue}>{carTransmission}</Text>
              </View>
              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>Seats:</Text>
                <Text style={styles.reviewValue}>{carSeats}</Text>
              </View>
              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>Rating:</Text>
                <Text style={styles.reviewValue}>{carRating}/5</Text>
              </View>
              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>Availability:</Text>
                <Text style={styles.reviewValue}>{carAvailability}</Text>
              </View>
              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>Fuel Avg:</Text>
                <Text style={styles.reviewValue}>{carFuelAverage} km/l</Text>
              </View>
              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>Has Tracker:</Text>
                <Text style={styles.reviewValue}>{hasTracker}</Text>
              </View>
              {hasTracker === "Yes" && (
                <>
                  <View style={styles.reviewItem}>
                    <Text style={styles.reviewLabel}>Tracker API:</Text>
                    <Text style={styles.reviewValue}>{trackerAPI}</Text>
                  </View>
                  <View style={styles.reviewItem}>
                    <Text style={styles.reviewLabel}>Tracker API Key:</Text>
                    <Text style={styles.reviewValue}>{trackerAPIKey.replace(/./g, '*')}</Text>
                  </View>
                </>
              )}
              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>Description:</Text>
                <Text style={styles.reviewValue}>{carDescription}</Text>
              </View>
              
              <Text style={[styles.sectionTitle, {marginTop: 15}]}>Images</Text>
              <View style={styles.reviewImages}>
                {carImages.map((u, i) => (
                  <View key={i} style={styles.reviewImageContainer}>
                    {u ? (
                      <Image source={{ uri: u }} style={styles.reviewImg} />
                    ) : (
                      <View style={[styles.reviewImg, styles.emptyImage]}>
                        <Ionicons name="image" size={24} color="#ccc" />
                      </View>
                    )}
                    <Text style={styles.imageIndex}>Image {i + 1}</Text>
                  </View>
                ))}
              </View>
            </ScrollView>

            <View style={styles.reviewBtns}>
              <TouchableOpacity
                style={[styles.btn, { flex: 1, marginRight: 6 }]}
                onPress={handleAddCar}
                disabled={posting}
              >
                {posting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.btnText}>Confirm</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.btn,
                  { flex: 1, backgroundColor: "#6b7280", marginLeft: 6 },
                ]}
                onPress={() => setReviewVisible(false)}
                disabled={posting}
              >
                <Text style={styles.btnText}>Edit</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

/* ---------- styles ---------- */
const styles = StyleSheet.create({
  container: { 
    padding: 20, 
    backgroundColor: "#f9fafb",
    paddingBottom: 40,
  },
  title: { 
    fontSize: 28, 
    fontWeight: "700", 
    color: primary, 
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 10,
    marginVertical: 8,
    elevation: 2,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  field: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 10,
    marginVertical: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  fieldLabel: { 
    fontWeight: "600", 
    color: "#374151",
    fontSize: 16,
  },
  fieldValue: { 
    color: "#111827",
    fontSize: 16,
  },
  imageSection: {
    marginVertical: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: primary,
    marginBottom: 10,
  },
  imageRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: 'wrap',
  },
  imagePicker: {
    width: '48%',
    height: 120,
    borderRadius: 10,
    backgroundColor: "#f3f4f6",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    position: 'relative',
  },
  image: { 
    width: "100%", 
    height: "100%",
    resizeMode: 'cover',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(30,58,138,0.45)",
    justifyContent: "center",
    alignItems: "center",
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageText: { 
    fontSize: 14, 
    color: primary,
    marginTop: 5,
    fontWeight: '500',
  },
  btn: {
    backgroundColor: primary,
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
    elevation: 3,
  },
  btnText: { 
    color: "#fff", 
    textAlign: "center", 
    fontWeight: "bold",
    fontSize: 16,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
  },
  modalBox: {
    backgroundColor: "#fff",
    margin: 20,
    borderRadius: 12,
    padding: 20,
    maxHeight: "70%",
    elevation: 5,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "600",
    marginBottom: 15,
    color: primary,
    textAlign: 'center',
  },
  optionContainer: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  option: { 
    fontSize: 16, 
    color: "#111827",
  },
  cancelBtn: {
    padding: 12,
    marginTop: 10,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
  },
  cancelText: { 
    textAlign: "center", 
    color: primary,
    fontWeight: '600',
    fontSize: 16,
  },
  reviewBox: {
    backgroundColor: "#fff",
    margin: 20,
    borderRadius: 12,
    padding: 20,
    maxHeight: "80%",
    elevation: 5,
  },
  reviewContent: {
    maxHeight: '80%',
  },
  reviewItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  reviewLabel: {
    fontWeight: '600',
    color: '#374151',
    fontSize: 15,
  },
  reviewValue: {
    color: '#111827',
    fontSize: 15,
    flexShrink: 1,
    textAlign: 'right',
    maxWidth: '60%',
  },
  reviewImages: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  reviewImageContainer: {
    width: '48%',
    marginBottom: 15,
    alignItems: 'center',
  },
  reviewImg: { 
    width: '100%', 
    height: 120, 
    borderRadius: 8,
    resizeMode: 'cover',
  },
  emptyImage: {
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  imageIndex: {
    marginTop: 5,
    fontSize: 14,
    color: '#6b7280',
  },
  reviewBtns: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 15,
  },
});

export default AddCategoryScreen;