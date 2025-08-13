import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Modal,
  ActivityIndicator,
  Dimensions,
  Alert,
  Platform,
  RefreshControl
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import Icon2 from 'react-native-vector-icons/FontAwesome5';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';

const { width } = Dimensions.get('window');

const HomeScreen = ({ navigation }) => {
  const [cars, setCars] = useState([]);
  const [brands, setBrands] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [brandLoading, setBrandLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [addBrandModalVisible, setAddBrandModalVisible] = useState(false);
  const [newBrandName, setNewBrandName] = useState("");
  const [newBrandLogo, setNewBrandLogo] = useState(null);
  const [isLogoSelected, setIsLogoSelected] = useState(false);

  const API_URL = 'https://car-rental-60102-default-rtdb.firebaseio.com/';
  const CARS_API = `${API_URL}cars.json`;
  const BRANDS_API = `${API_URL}brands.json`;
  const BOOKINGS_API = `${API_URL}bookings.json`;

  useEffect(() => {
    (async () => {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission required', 'Sorry, we need camera roll permissions to select images.');
        }
      }
    })();
  }, []);

  const fetchCars = async () => {
    try {
      setRefreshing(true);
      const response = await fetch(CARS_API);
      const data = await response.json();

      if (!data) {
        setCars([]);
      } else {
        const formattedData = Object.keys(data).map((key) => {
          const carData = data[key];
          
          let mainImageSource;
          if (carData.mainImage?.startsWith('data:image')) {
            mainImageSource = { uri: carData.mainImage };
          } else if (carData.mainImage) {
            mainImageSource = { uri: carData.mainImage };
          }

          return {
            id: key,
            ...carData,
            mainImage: mainImageSource,
          };
        });
        setCars(formattedData);
      }
    } catch (error) {
      console.error('Error fetching car data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchCars();
    }, [])
  );

  const fetchBrands = async () => {
    try {
      setBrandLoading(true);
      const response = await fetch(BRANDS_API);
      const data = await response.json();

      if (!data) {
        setBrands([]);
      } else {
        const formattedData = Object.keys(data).map((key) => {
          const brandData = data[key];
          let logoSource;
          if (brandData.logo?.startsWith('data:image')) {
            logoSource = { uri: brandData.logo };
          } else if (brandData.logo) {
            logoSource = { uri: brandData.logo };
          } 

          return {
            id: key,
            ...brandData,
            logo: logoSource,
          };
        });
        setBrands(formattedData);
      }
    } catch (error) {
      console.error('Error fetching brand data:', error);
    } finally {
      setBrandLoading(false);
    }
  };

  const fetchBookings = async () => {
    try {
      setBookingLoading(true);
      const response = await fetch(BOOKINGS_API);
      const data = await response.json();

      if (!data) {
        setBookings([]);
      } else {
        const formattedData = Object.keys(data).map((key) => {
          return {
            id: key,
            ...data[key],
          };
        });
        setBookings(formattedData);
      }
    } catch (error) {
      console.error('Error fetching booking data:', error);
    } finally {
      setBookingLoading(false);
    }
  };

  useEffect(() => {
    fetchCars();
    fetchBrands();
    fetchBookings();
  }, []);

  const handleCarClick = (carId) => {
    navigation.navigate('CarDetail', { carId });
  };

  const isCarBooked = (carId) => {
    return bookings.some(booking => booking.carId === carId);
  };

  const filteredCars = cars.filter(car => {
    const matchesSearch = searchQuery === "" || 
      (car.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
       car.model?.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesBrand = !selectedBrand || 
      (car.brand && car.brand.toLowerCase() === selectedBrand.toLowerCase());
    
    return matchesSearch && matchesBrand;
  }).map(car => ({
    ...car,
    isBooked: isCarBooked(car.id)
  }));

  const groupedCars = [];
  for (let i = 0; i < filteredCars.length; i += 2) {
    groupedCars.push(filteredCars.slice(i, i + 2));
  }

  const onRefresh = () => {
    fetchCars();
    fetchBrands();
    fetchBookings();
  };

  const pickImage = async () => {
    try {
      let result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 1,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const base64Image = `data:image/jpeg;base64,${asset.base64}`;
        setNewBrandLogo(base64Image);
        setIsLogoSelected(true);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to select image');
    }
  };

  const handleAddBrand = async () => {
    if (!newBrandName.trim()) {
      Alert.alert('Error', 'Please enter brand name');
      return;
    }

    if (!isLogoSelected) {
      Alert.alert('Error', 'Please select brand logo');
      return;
    }

    try {
      const response = await fetch(BRANDS_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newBrandName,
          logo: newBrandLogo,
        }),
      });

      if (response.ok) {
        Alert.alert('Success', 'Brand added successfully');
        setNewBrandName('');
        setNewBrandLogo(null);
        setIsLogoSelected(false);
        setAddBrandModalVisible(false);
        fetchBrands();
      } else {
        throw new Error('Failed to add brand');
      }
    } catch (error) {
      console.error('Error adding brand:', error);
      Alert.alert('Error', 'Failed to add brand');
    }
  };

  const handleDeleteBrand = async (brandId) => {
    try {
      const response = await fetch(`${API_URL}brands/${brandId}.json`, {
        method: 'DELETE',
      });

      if (response.ok) {
        Alert.alert('Success', 'Brand deleted successfully');
        fetchBrands();
        if (selectedBrand === brands.find(b => b.id === brandId)?.name) {
          setSelectedBrand(null);
        }
      } else {
        throw new Error('Failed to delete brand');
      }
    } catch (error) {
      console.error('Error deleting brand:', error);
      Alert.alert('Error', 'Failed to delete brand');
    }
  };

  const clearFilters = () => {
    setSelectedBrand(null);
    setSearchQuery("");
  };

  return (
      <SafeAreaView style={styles.safeArea}>
           <ScrollView
  contentContainerStyle={styles.scrollContainer}
  showsVerticalScrollIndicator={false}
  style={{ flex: 1 }}
>
      {/* Header */}
      <View style={styles.headerContainer}>
        <Text style={styles.headerTitle}>Discover Your Perfect Ride</Text>
        <Text style={styles.headerSubtitle}>Premium cars for every occasion</Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Icon name="search" size={20} color="#666" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by car name or model..."
          placeholderTextColor="#999"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {(searchQuery.length > 0 || selectedBrand) && (
          <TouchableOpacity onPress={clearFilters} style={styles.clearSearch}>
            <Icon name="close" size={20} color="#666" />
          </TouchableOpacity>
        )}
      </View>

      {/* Brands Section */}
      <View style={styles.sectionContainer}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Popular Brands</Text>
          <TouchableOpacity onPress={() => setModalVisible(true)} style={styles.seeAllButton}>
            <Text style={styles.seeAllText}>View All</Text>
            <Icon name="chevron-right" size={16} color="#007AFF" />
          </TouchableOpacity>
        </View>

        {selectedBrand && (
          <View style={styles.filterIndicator}>
            <Text style={styles.filterText}>Showing: {selectedBrand}</Text>
            <TouchableOpacity onPress={() => setSelectedBrand(null)} style={styles.clearFilterButton}>
              <Icon name="close" size={16} color="#FF3B30" />
            </TouchableOpacity>
          </View>
        )}

        {brandLoading ? (
          <ActivityIndicator size="small" color="#007AFF" style={styles.brandLoading} />
        ) : (
          <ScrollView 
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.brandsList}
          >
            {brands.slice(0, 5).map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.brandCard,
                  selectedBrand === item.name && styles.selectedBrandCard
                ]}
                onPress={() => setSelectedBrand(item.name)}
              >
                <Image source={item.logo} style={styles.brandLogo} />
                <Text style={styles.brandName}>{item.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Cars Section */}
      <View style={styles.sectionContainer}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Available Cars</Text>
          <Text style={styles.carCount}>{filteredCars.length} {filteredCars.length === 1 ? 'car' : 'cars'} found</Text>
        </View>

        {loading || bookingLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
          </View>
        ) : filteredCars.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Icon2 name="car-crash" size={50} color="#ccc" />
            <Text style={styles.emptyText}>No cars found</Text>
            <Text style={styles.emptySubtext}>
              {selectedBrand ? `No ${selectedBrand} cars available` : 'Try adjusting your search'}
            </Text>
            <TouchableOpacity 
              style={styles.refreshButton}
              onPress={onRefresh}
            >
              <Icon name="refresh" size={20} color="#007AFF" />
              <Text style={styles.refreshText}>Refresh</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View>
            {groupedCars.map((row, rowIndex) => (
              <View key={rowIndex} style={styles.carRow}>
                {row.map((car) => (
                  <TouchableOpacity 
                    key={car.id} 
                    style={styles.carCard}
                    onPress={() => handleCarClick(car.id)}
                  >
                    <View style={styles.carImageContainer}>
                      <Image 
                        source={car.mainImage} 
                        style={styles.carImage} 
                        resizeMode="cover"
                      />
                      {car.isBooked && (
                        <View style={styles.bookedBadge}>
                          <Text style={styles.bookedText}>Booked</Text>
                        </View>
                      )}
                      <View style={[
                        styles.availabilityBadge,
                        (car.available === true || car.availability?.toString().toLowerCase() === 'available')
                          ? styles.availableBadge
                          : styles.unavailableBadge
                      ]}>
                        <Text style={styles.availabilityText}>
                          {(car.available === true || car.availability?.toString().toLowerCase() === 'available')
                            ? "Available"
                            : "Unavailable"}
                        </Text>
                      </View>
                      <View style={styles.priceTag}>
                        <Text style={styles.priceText}>Rs {car.price}/day</Text>
                      </View>
                    </View>
                    <View style={styles.carInfo}>
                      <Text style={styles.carBrand}>{car.brand || 'Unknown Brand'}</Text>
                      <Text style={styles.carModel}>{car.name} {car.model}</Text>
                      <View style={styles.carSpecs}>
                        <View style={styles.specItem}>
                          <Icon name="event-seat" size={16} color="#666" />
                          <Text style={styles.specText}>{car.seats || 4}</Text>
                        </View>
                        <View style={styles.specItem}>
                          <Icon2 name="gas-pump" size={14} color="#666" />
                          <Text style={styles.specText}>{car.fuelType || 'Petrol'}</Text>
                        </View>
                        <View style={styles.specItem}>
                          <Icon name="speed" size={16} color="#666" />
                          <Text style={styles.specText}>{car.transmission || 'Automatic'}</Text>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <TouchableOpacity 
          style={styles.primaryButton}
          onPress={() => navigation.navigate('AddCategory')}
        >
          <Icon name="add" size={20} color="#fff" />
          <Text style={styles.primaryButtonText}>Add New Car</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.secondaryButton}
          onPress={() => setAddBrandModalVisible(true)}
        >
          <Icon name="branding-watermark" size={20} color="#007AFF" />
          <Text style={styles.secondaryButtonText}>Add Brand</Text>
        </TouchableOpacity>
      </View>

      {/* All Brands Modal */}
      <Modal 
        visible={modalVisible} 
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>All Brands</Text>
            <TouchableOpacity 
              onPress={() => setModalVisible(false)}
              style={styles.modalCloseButton}
            >
              <Icon name="close" size={24} color="#000" />
            </TouchableOpacity>
          </View>
          
          {brandLoading ? (
            <ActivityIndicator size="large" color="#007AFF" style={styles.modalLoading} />
          ) : (
            <FlatList
              data={brands}
              keyExtractor={(item) => item.id}
              numColumns={3}
              scrollEnabled={false}
              contentContainerStyle={styles.modalBrandsGrid}
              renderItem={({ item }) => (
                <View style={styles.modalBrandCardContainer}>
                  <TouchableOpacity
                    style={styles.modalBrandCard}
                    onPress={() => {
                      setSelectedBrand(item.name);
                      setModalVisible(false);
                    }}
                  >
                    <Image source={item.logo} style={styles.modalBrandLogo} />
                    <Text style={styles.modalBrandName}>{item.name}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.deleteBrandButton}
                    onPress={() => handleDeleteBrand(item.id)}
                  >
                    <Icon name="delete" size={18} color="#FF3B30" />
                  </TouchableOpacity>
                </View>
              )}
            />
          )}
        </View>
      </Modal>

      {/* Add Brand Modal */}
      <Modal
        visible={addBrandModalVisible}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.addBrandModalContainer}>
          <View style={styles.addBrandModalContent}>
            <Text style={styles.addBrandModalTitle}>Add New Brand</Text>
            
            <TextInput
              style={styles.addBrandInput}
              placeholder="Brand Name"
              value={newBrandName}
              onChangeText={setNewBrandName}
            />
            
            <TouchableOpacity 
              style={styles.imagePickerButton}
              onPress={pickImage}
            >
              <Text style={styles.imagePickerText}>
                {isLogoSelected ? 'Logo Selected ✔' : 'Select Brand Logo'}
              </Text>
            </TouchableOpacity>
            
            {isLogoSelected && (
              <View style={styles.imagePreviewContainer}>
                <Image 
                  source={{ uri: newBrandLogo }} 
                  style={styles.imagePreview} 
                  resizeMode="contain"
                />
              </View>
            )}
            
            <View style={styles.addBrandButtons}>
              <TouchableOpacity 
                style={styles.addBrandCancelButton}
                onPress={() => {
                  setAddBrandModalVisible(false);
                  setNewBrandName('');
                  setNewBrandLogo(null);
                  setIsLogoSelected(false);
                }}
              >
                <Text style={styles.addBrandButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.addBrandSubmitButton}
                onPress={handleAddBrand}
              >
                <Text style={styles.addBrandButtonText}>Add Brand</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
   
    </SafeAreaView>
    
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollViewContent: {
    paddingBottom: 20,
  },
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  headerContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
    backgroundColor: '#007AFF',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#ffffff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#e6f2ff',
    marginTop: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    marginHorizontal: 20,
    marginVertical: 15,
    paddingHorizontal: 15,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  clearSearch: {
    padding: 5,
  },
  sectionContainer: {
    marginBottom: 20,
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginHorizontal: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seeAllText: {
    color: '#007AFF',
    fontSize: 14,
    marginRight: 4,
  },
  carCount: {
    fontSize: 14,
    color: '#666',
  },
  filterIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e6f2ff',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  filterText: {
    fontSize: 14,
    color: '#007AFF',
    marginRight: 8,
  },
  clearFilterButton: {
    padding: 4,
  },
  brandsList: {
    paddingHorizontal: 5,
  },
  brandLoading: {
    paddingVertical: 20,
  },
  brandCard: {
    width: 80,
    alignItems: 'center',
    marginRight: 15,
    padding: 10,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eaeaea',
  },
    safeArea: {
    flex: 1,
    backgroundColor: 'white', // or your background color
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 50, // so last item isn’t hidden behind keyboard
  },
  selectedBrandCard: {
    borderWidth: 2,
    borderColor: '#007AFF',
    backgroundColor: '#e6f2ff',
  },
  brandLogo: {
    width: 40,
    height: 40,
    resizeMode: 'contain',
    marginBottom: 8,
  },
  brandName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#333',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 15,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 5,
    textAlign: 'center',
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#e6f2ff',
    borderRadius: 20,
  },
  refreshText: {
    color: '#007AFF',
    fontSize: 14,
    marginLeft: 8,
  },
  carRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  carCard: {
    width: (width - 50) / 2,
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#eaeaea',
  },
  carImageContainer: {
    width: '100%',
    height: 120,
    position: 'relative',
  },
  carImage: {
    width: '100%',
    height: '100%',
  },
  bookedBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(255, 193, 7, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  bookedText: {
    color: '#000',
    fontSize: 12,
    fontWeight: '600',
  },
  availabilityBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  availableBadge: {
    backgroundColor: 'rgba(40, 167, 69, 0.9)',
  },
  unavailableBadge: {
    backgroundColor: 'rgba(220, 53, 69, 0.9)',
  },
  availabilityText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  priceTag: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    backgroundColor: 'rgba(0, 122, 255, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  priceText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  carInfo: {
    padding: 12,
  },
  carBrand: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  carModel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  carSpecs: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  specItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  specText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eaeaea',
  },
  primaryButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    borderRadius: 8,
    marginRight: 10,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  secondaryButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#007AFF',
    paddingVertical: 12,
    borderRadius: 8,
  },
  secondaryButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eaeaea',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  modalCloseButton: {
    padding: 5,
  },
  modalLoading: {
    marginTop: 50,
  },
  modalBrandsGrid: {
    padding: 15,
  },
  modalBrandCardContainer: {
    position: 'relative',
    width: (width - 60) / 3,
    margin: 10,
  },
  modalBrandCard: {
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eaeaea',
  },
  modalBrandLogo: {
    width: 50,
    height: 50,
    resizeMode: 'contain',
    marginBottom: 10,
  },
  modalBrandName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    textAlign: 'center',
  },
  deleteBrandButton: {
    position: 'absolute',
    top: 5,
    right: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 10,
    padding: 5,
  },
  addBrandModalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  addBrandModalContent: {
    width: '80%',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
  },
  addBrandModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 20,
    textAlign: 'center',
  },
  addBrandInput: {
    borderWidth: 1,
    borderColor: '#eaeaea',
    borderRadius: 5,
    padding: 10,
    marginBottom: 15,
  },
  imagePickerButton: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 5,
    alignItems: 'center',
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#eaeaea',
  },
  imagePickerText: {
    color: '#007AFF',
    fontWeight: '600',
  },
  imagePreviewContainer: {
    alignItems: 'center',
    marginBottom: 15,
  },
  imagePreview: {
    width: 100,
    height: 100,
    borderRadius: 10,
  },
  addBrandButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  addBrandCancelButton: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 5,
    marginRight: 10,
    alignItems: 'center',
  },
  addBrandSubmitButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 5,
    alignItems: 'center',
  },
  addBrandButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default HomeScreen;