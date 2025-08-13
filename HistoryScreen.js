import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  Alert,
  ScrollView,
  Image,
  TextInput,
  RefreshControl,
  Dimensions,
  Platform,  
  ImageBackground
} from 'react-native';
import moment from 'moment';
import axios from 'axios';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { Picker } from '@react-native-picker/picker';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation } from '@react-navigation/native';
import AwesomeAlert from 'react-native-awesome-alerts';

const { width, height } = Dimensions.get('window');

const HistoryScreen = () => {
  const navigation = useNavigation();
  const [bookings, setBookings] = useState([]);
  const [returnedCars, setReturnedCars] = useState([]);
  const [users, setUsers] = useState([]);
  const [cars, setCars] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userBookingsModalVisible, setUserBookingsModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [returnModalVisible, setReturnModalVisible] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [damageReport, setDamageReport] = useState('');
  const [returnNotes, setReturnNotes] = useState('');
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('users');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [monthsData, setMonthsData] = useState([]);
  const [bookingFilter, setBookingFilter] = useState('all');
  const [addUserModalVisible, setAddUserModalVisible] = useState(false);
  const [newBookingModalVisible, setNewBookingModalVisible] = useState(false);
  const [selectedCar, setSelectedCar] = useState(null);
  const [carSelectionModalVisible, setCarSelectionModalVisible] = useState(false);
  const [confirmBookingModalVisible, setConfirmBookingModalVisible] = useState(false);

  // Date picker states
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);

  // New user form state
  const [newUser, setNewUser] = useState({
    fullName: '',
    email: '',
    phone: '',
    cnic: '',
    cnicImage: null,
    dob: new Date(),
    gender: 'male',
    image: null,
    verified: false
  });

  // Booking form state
  const [newBooking, setNewBooking] = useState({
    userId: '',
    carId: '',
    startDate: new Date(),
    endDate: new Date(new Date().setDate(new Date().getDate() + 1)),
    needDriver: false,
    paidAmount: '0',
    remainingAmount: '0',
    timestamp: new Date().toISOString()
  });

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const [showNoTrackerAlert, setShowNoTrackerAlert] = useState(false);

  useEffect(() => {
    fetchData();
    (async () => {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'We need camera roll permissions to upload images');
      }
    })();
  }, []);

  const fetchData = async () => {
    try {
      setRefreshing(true);

      // Fetch cars data
      const carsResponse = await axios.get('https://car-rental-60102-default-rtdb.firebaseio.com/cars.json');
      const carsData = carsResponse.data ? Object.keys(carsResponse.data).map(key => ({
        id: key,
        ...carsResponse.data[key]
      })) : [];
      setCars(carsData);

      // Fetch users data
      const usersResponse = await axios.get('https://car-rental-60102-default-rtdb.firebaseio.com/users.json');
      const usersData = usersResponse.data
        ? Object.keys(usersResponse.data).map((key) => ({
            id: key,
            ...usersResponse.data[key],
            formattedDob: formatDate(usersResponse.data[key].dob)
          }))
        : [];
      setUsers(usersData);

      // Fetch bookings
      const bookingsResponse = await axios.get('https://car-rental-60102-default-rtdb.firebaseio.com/bookings.json');
      const bookingsData = bookingsResponse.data
        ? Object.keys(bookingsResponse.data).map((key) => {
            const booking = bookingsResponse.data[key];
            const carDetails = carsData.find(c => c.id === booking.carId) || {};
            const userDetails = usersData.find(u => u.id === booking.userId) || {};

            return {
              id: key,
              ...booking,
              ...userDetails,
              ...carDetails,
              carImage: carDetails.mainImage || null,
              formattedStartDate: formatDate(booking.startDate),
              formattedEndDate: formatDate(booking.endDate),
              formattedBookingTime: formatDate(booking.timestamp),
              isReturned: false,
            };
          })
        : [];

      // Fetch returned cars
      const returnsResponse = await axios.get('https://car-rental-60102-default-rtdb.firebaseio.com/returncar.json');
      const returnsData = returnsResponse.data
        ? Object.keys(returnsResponse.data).map((key) => {
            const returned = returnsResponse.data[key];
            const carDetails = carsData.find(c => c.id === returned.carId) || {};
            const userDetails = usersData.find(u => u.id === returned.userId) || {};

            return {
              id: key,
              ...returned,
              ...userDetails,
              ...carDetails,
              carImage: carDetails.mainImage || null,
              formattedStartDate: formatDate(returned.returnDate),
              formattedEndDate: formatDate(returned.returnDate),
              formattedBookingTime: formatDate(returned.returnDate),
              isReturned: true,
            };
          })
        : [];

      // Process monthly data
      const monthlyBookings = {};
      const monthlyReturns = {};
      
      bookingsData.forEach(booking => {
        const month = new Date(booking.startDate).getMonth();
        if (!monthlyBookings[month]) monthlyBookings[month] = [];
        monthlyBookings[month].push(booking);
      });

      returnsData.forEach(returned => {
        const month = new Date(returned.returnDate).getMonth();
        if (!monthlyReturns[month]) monthlyReturns[month] = [];
        monthlyReturns[month].push(returned);
      });

      const monthsData = months.map((monthName, index) => ({
        name: monthName,
        bookings: monthlyBookings[index] || [],
        returns: monthlyReturns[index] || []
      }));

      setMonthsData(monthsData);
      setBookings(bookingsData);
      setReturnedCars(returnsData);
    } catch (error) {
      console.error('Error fetching data:', error);
      Alert.alert('Error', 'Failed to load data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    fetchData();
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      if (typeof dateString === 'string' && dateString.match(/[a-zA-Z]/) && !moment(dateString, moment.ISO_8601, true).isValid()) {
        return dateString;
      }

      const date = moment(dateString, moment.ISO_8601, true);
      if (!date.isValid()) return 'N/A';

      return date.format('DD MMM YYYY, hh:mm A');
    } catch (e) {
      return 'N/A';
    }
  };

  const getStatus = (startDateRaw, endDateRaw, isReturned) => {
    if (isReturned) {
      return { text: 'Returned', color: '#43A047', icon: 'check-circle' };
    }

    const today = moment().startOf('day');
    const start = moment(startDateRaw, 'DD-MMM-YYYY').startOf('day');
    const end = moment(endDateRaw, 'DD-MMM-YYYY').startOf('day');

    if (!start.isValid() || !end.isValid()) {
      return { text: 'Booked', color: '#1E88E5', icon: 'directions-car' };
    }

    if (end.isBefore(today)) {
      return { text: 'Overdue', color: '#E53935', icon: 'warning' };
    } else if (start.isAfter(today)) {
      return { text: 'Upcoming', color: '#FFA000', icon: 'schedule' };
    } else if (today.isSameOrAfter(start) && today.isSameOrBefore(end)) {
      return { text: 'Ongoing', color: '#1E88E5', icon: 'directions-car' };
    }
    return { text: 'Booked', color: '#1E88E5', icon: 'directions-car' };
  };

  const pickImage = async (type) => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
      base64: true
    });

    if (!result.canceled) {
      const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
      if (type === 'user') {
        setNewUser({...newUser, image: base64Image});
      } else if (type === 'cnic') {
        setNewUser({...newUser, cnicImage: base64Image});
      }
    }
  };

const handleStartDateChange = (event, selectedDate) => {
  if (event.type === 'set' && selectedDate) {
    setNewBooking(prev => ({ ...prev, startDate: selectedDate }));
  }
  setShowStartDatePicker(false);
};

const handleEndDateChange = (event, selectedDate) => {
  if (event.type === 'set' && selectedDate) {
    setNewBooking(prev => ({ ...prev, endDate: selectedDate }));
  }
  setShowEndDatePicker(false);
};
  const addNewUser = async () => {
    if (!newUser.fullName || !newUser.email || !newUser.cnic || !newUser.cnicImage) {
      Alert.alert('Error', 'Please fill all required fields including CNIC image');
      return;
    }

    try {
      const userData = {
        ...newUser,
        dob: newUser.dob.toISOString(),
        verified: true
      };

      await axios.post(
        'https://car-rental-60102-default-rtdb.firebaseio.com/users.json',
        userData
      );

      Alert.alert('Success', 'User added successfully');
      setAddUserModalVisible(false);
      setNewUser({
        fullName: '',
        email: '',
        phone: '',
        cnic: '',
        cnicImage: null,
        dob: new Date(),
        gender: 'male',
        image: null,
        verified: false
      });
      fetchData();
    } catch (error) {
      console.error('Error adding user:', error);
      Alert.alert('Error', 'Failed to add user');
    }
  };

  const deleteUser = async (userId) => {
    try {
      await axios.delete(
        `https://car-rental-60102-default-rtdb.firebaseio.com/users/${userId}.json`
      );
      Alert.alert('Success', 'User deleted successfully');
      fetchData();
    } catch (error) {
      console.error('Error deleting user:', error);
      Alert.alert('Error', 'Failed to delete user');
    }
  };

  const createBooking = async () => {
    if (!newBooking.userId || !newBooking.carId) {
      Alert.alert('Error', 'Please select a user and car');
      return;
    }
    const selectedCarObj = cars.find(c => c.id === newBooking.carId);
    const selectedUserObj = users.find(u => u.id === newBooking.userId);
    if (!selectedCarObj) {
      Alert.alert('Error', 'Selected car not found');
      return;
    }
    // Calculate 30% of the car price
    const carPrice = parseInt(selectedCarObj.price || '0');
    const thirtyPercent = Math.floor(carPrice * 0.3);
    setNewBooking({
      ...newBooking,
      paidAmount: thirtyPercent.toString(),
      remainingAmount: (carPrice - thirtyPercent).toString()
    });
    setConfirmBookingModalVisible(true);
  };

  const confirmBooking = async () => {
    try {
      const selectedCarObj = cars.find(c => c.id === newBooking.carId);
      const selectedUserObj = users.find(u => u.id === newBooking.userId);
      const bookingData = {
        ...newBooking,
        startDate: newBooking.startDate.toISOString(),
        endDate: newBooking.endDate.toISOString(),
        timestamp: new Date().toISOString(),
        userDetails: selectedUserObj,
        carDetails: selectedCarObj
      };
      await axios.post(
        'https://car-rental-60102-default-rtdb.firebaseio.com/bookings.json',
        bookingData
      );
      Alert.alert('Success', 'Booking created successfully');
      setNewBookingModalVisible(false);
      setConfirmBookingModalVisible(false);
      setNewBooking({
        userId: '',
        carId: '',
        startDate: new Date(),
        endDate: new Date(new Date().setDate(new Date().getDate() + 1)),
        needDriver: false,
        paidAmount: '0',
        remainingAmount: '0',
        timestamp: new Date().toISOString()
      });
      fetchData();
    } catch (error) {
      console.error('Error creating booking:', error);
      Alert.alert('Error', 'Failed to create booking');
    }
  };

  const cancelBooking = async (bookingId) => {
    try {
      await axios.delete(
        `https://car-rental-60102-default-rtdb.firebaseio.com/bookings/${bookingId}.json`
      );
      Alert.alert('Success', 'Booking cancelled successfully');
      fetchData();
    } catch (error) {
      console.error('Error cancelling booking:', error);
      Alert.alert('Error', 'Failed to cancel booking');
    }
  };

  const handleReturnCar = async () => {
    if (!selectedBooking) return;

    try {
      const returnData = {
        bookingId: selectedBooking.id,
        carId: selectedBooking.carId,
        userId: selectedBooking.userId,
        userName: selectedBooking.userName,
        carModel: selectedBooking.carName || `${selectedBooking.brand} ${selectedBooking.model}`,
        returnDate: new Date().toISOString(),
        paymentStatus,
        paidAmount: selectedBooking.paidAmount || '0',
        remainingAmount: selectedBooking.remainingAmount || '0',
        totalAmount: (
          parseInt(selectedBooking.paidAmount || '0') +
          parseInt(selectedBooking.remainingAmount || '0')
        ).toString(),
        damageReport,
        returnNotes,
        status: 'returned'
      };

      await axios.post(
        'https://car-rental-60102-default-rtdb.firebaseio.com/returncar.json',
        returnData
      );

      await axios.delete(
        `https://car-rental-60102-default-rtdb.firebaseio.com/bookings/${selectedBooking.id}.json`
      );

      setBookings(prev => prev.filter(b => b.id !== selectedBooking.id));
      setReturnedCars(prev => [...prev, returnData]);

      Alert.alert('Success', 'Car returned successfully');
      setReturnModalVisible(false);
      setConfirmModalVisible(false);
      setModalVisible(false);
    } catch (error) {
      console.error('Error returning car:', error);
      Alert.alert('Error', 'Failed to process car return');
    }
  };

  const renderItem = ({ item }) => {
    const status = getStatus(item.startDate, item.endDate, item.isReturned);
    let displayImage = null;

    if (item.carImage) {
      displayImage = { uri: item.carImage };
    } else if (item.image) {
      displayImage = { uri: item.image };
    }

    const carName = item.carName || 
                   (item.brand && item.model ? `${item.brand} ${item.model}` : 'Booked Car');

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => {
          setSelectedBooking({
            ...item,
            status
          });
          setModalVisible(true);
        }}
      >
        <View style={styles.cardHeaderStyled}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', minWidth: 0 }}>
            <Text style={styles.carNameStyled} numberOfLines={1} ellipsizeMode="tail">{carName}</Text>
            <View style={[styles.statusBadgeStyledPro, { backgroundColor: status.color+'22', borderColor: status.color, shadowColor: status.color, maxWidth: 120, marginLeft: 6 }]}> {/* Pro badge, max width */}
              <Icon name={status.icon} size={16} color={status.color} style={{ marginRight: 4 }} />
              <Text style={[styles.statusTextStyledPro, { color: status.color }]} numberOfLines={1} ellipsizeMode="tail">{status.text}</Text>
            </View>
          </View>
        </View>

        {displayImage ? (
          <Image
            source={displayImage}
            style={styles.carImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.carIcon}>
            <Icon name="directions-car" size={30} color="#1E88E5" />
          </View>
        )}

        <View style={styles.cardFooterStyled}>
          <View style={styles.dateContainerStyled}>
            <Icon name="date-range" size={16} color="#757575" style={{ marginRight: 2 }} />
            <Text style={styles.bookingDatesStyled}>
              {item.formattedStartDate} - {item.formattedEndDate}
            </Text>
          </View>
          <View style={styles.priceBadgeStyled}>
            <Text style={styles.priceTextStyled}>
              Rs {parseInt(item.paidAmount || '0') + parseInt(item.remainingAmount || '0')}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderUsersTab = () => (
    <View style={{flex: 1}}>
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => setAddUserModalVisible(true)}
      >
        <LinearGradient
          colors={['#4CAF50', '#2E7D32']}
          style={styles.addButtonGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <Icon name="person-add" size={20} color="#fff" />
          <Text style={styles.addButtonText}>ADD NEW CUSTOMER</Text>
        </LinearGradient>
      </TouchableOpacity>

      <FlatList
        data={users.filter(user => 
          user.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          user.cnic?.includes(searchQuery)
        )}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="people" size={50} color="#BBDEFB" />
            <Text style={styles.emptyText}>No users found</Text>
          </View>
        }
        renderItem={({ item }) => {
          const userBookings = bookings.filter(b => b.userId === item.id);
          const userReturns = returnedCars.filter(r => r.userId === item.id);
          
          return (
            <View style={styles.userCard}>
              <View style={styles.userInfo}>
                {item.image ? (
                  <Image source={{ uri: item.image }} style={styles.userAvatar} />
                ) : (
                  <View style={styles.userAvatar}>
                    <Icon name="person" size={24} color="#fff" />
                  </View>
                )}
                <View style={styles.userDetails}>
                  <Text style={styles.userName}>{item.fullName || 'Unnamed User'}</Text>
                  <Text style={styles.userEmail}>{item.email}</Text>
                  
                  <View style={styles.userStats}>
                    <View style={styles.statItem}>
                      <Icon name="directions-car" size={14} color="#1E88E5" />
                      <Text style={styles.statText}>{userBookings.length} Bookings</Text>
                    </View>
                    <View style={styles.statItem}>
                      <Icon name="check-circle" size={14} color="#43A047" />
                      <Text style={styles.statText}>{userReturns.length} Returns</Text>
                    </View>
                  </View>
                </View>
              </View>
              
              <View style={styles.userActions}>
                <TouchableOpacity
                  style={[styles.userActionButton, styles.viewButton]}
                  onPress={() => {
                    setSelectedUser(item);
                    setUserBookingsModalVisible(true);
                  }}
                >
                  <Icon name="visibility" size={16} color="#fff" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.userActionButton, styles.deleteButton]}
                  onPress={() => deleteUser(item.id)}
                >
                  <Icon name="delete" size={16} color="#fff" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.userActionButton, styles.bookingButton]}
                  onPress={() => {
                    setSelectedUser(item);
                    setNewBooking({
                      ...newBooking,
                      userId: item.id
                    });
                    setNewBookingModalVisible(true);
                  }}
                >
                  <Icon name="add-shopping-cart" size={16} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
      />
    </View>
  );

  const renderMonthsTab = () => {
    const filteredMonth = monthsData.find((_, index) => index === selectedMonth - 1);

    return (
      <View style={styles.monthContainer}>
        <View style={styles.monthPickerContainer}>
          <Text style={styles.pickerLabel}>Select Month:</Text>
          <Picker
            selectedValue={selectedMonth}
            style={styles.monthPicker}
            onValueChange={(itemValue) => setSelectedMonth(itemValue)}
          >
            {months.map((month, index) => (
              <Picker.Item key={index} label={month} value={index + 1} />
            ))}
          </Picker>
        </View>

        <ScrollView contentContainerStyle={styles.monthScrollView}>
          {filteredMonth && (
            <View style={styles.monthCard}>
              <Text style={styles.monthTitle}>{filteredMonth.name}</Text>
              
              <View style={styles.monthSection}>
                <Text style={styles.sectionTitle}>Bookings ({filteredMonth.bookings.length})</Text>
                {filteredMonth.bookings.length > 0 ? (
                  filteredMonth.bookings.map(booking => (
                    <TouchableOpacity 
                      key={booking.id} 
                      style={styles.bookingItem}
                      onPress={() => {
                        setSelectedBooking(booking);
                        setModalVisible(true);
                      }}
                    >
                      <View style={styles.bookingCarImageContainer}>
                        {booking.carImage ? (
                          <Image source={{ uri: booking.carImage }} style={styles.bookingCarImage} />
                        ) : (
                          <View style={styles.bookingCarPlaceholder}>
                            <Icon name="directions-car" size={30} color="#1E88E5" />
                          </View>
                        )}
                      </View>
                      <View style={styles.bookingInfo}>
                        <Text style={styles.bookingText}>{booking.userName} - {booking.carName || `${booking.brand} ${booking.model}`}</Text>
                        <Text style={styles.bookingDate}>{booking.formattedStartDate} to {booking.formattedEndDate}</Text>
                        <View style={styles.priceTag}>
                          <Text style={styles.priceTagText}>
                            Rs {parseInt(booking.paidAmount || '0') + parseInt(booking.remainingAmount || '0')}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))
                ) : (
                  <Text style={styles.noDataText}>No bookings this month</Text>
                )}
              </View>

              <View style={styles.monthSection}>
                <Text style={styles.sectionTitle}>Returns ({filteredMonth.returns.length})</Text>
                {filteredMonth.returns.length > 0 ? (
                  filteredMonth.returns.map(returned => (
                    <TouchableOpacity 
                      key={returned.id} 
                      style={styles.returnItem}
                      onPress={() => {
                        setSelectedBooking(returned);
                        setModalVisible(true);
                      }}
                    >
                      <View style={styles.bookingCarImageContainer}>
                        {returned.carImage ? (
                          <Image source={{ uri: returned.carImage }} style={styles.bookingCarImage} />
                        ) : (
                          <View style={styles.bookingCarPlaceholder}>
                            <Icon name="directions-car" size={30} color="#1E88E5" />
                          </View>
                        )}
                      </View>
                      <View style={styles.bookingInfo}>
                        <Text style={styles.returnText}>{returned.userName} - {returned.carName || `${returned.brand} ${returned.model}`}</Text>
                        <Text style={styles.returnDate}>Returned on: {returned.formattedBookingTime}</Text>
                        <View style={styles.priceTag}>
                          <Text style={styles.priceTagText}>
                            Rs {parseInt(returned.paidAmount || '0') + parseInt(returned.remainingAmount || '0')}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))
                ) : (
                  <Text style={styles.noDataText}>No returns this month</Text>
                )}
              </View>
            </View>
          )}
        </ScrollView>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1E88E5" />
        <Text style={styles.loadingText}>Loading your bookings...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#1E88E5', '#0D47A1']}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
      >
        <Text style={styles.headerTitle}>Booking History</Text>
        <TouchableOpacity onPress={handleRefresh} style={styles.refreshButton}>
          <Icon name="refresh" size={24} color="#fff" />
        </TouchableOpacity>
      </LinearGradient>

      <View style={styles.searchContainer}>
        <Icon name="search" size={20} color="#757575" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search bookings..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#9E9E9E"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearSearchButton}>
            <Icon name="close" size={20} color="#757575" />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'bookings' && styles.activeTab]}
          onPress={() => setActiveTab('bookings')}
        >
          <Icon 
            name="directions-car" 
            size={20} 
            color={activeTab === 'bookings' ? '#fff' : '#1E88E5'} 
          />
          <Text style={[styles.tabText, activeTab === 'bookings' && styles.activeTabText]}>
            Car Bookings
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'users' && styles.activeTab]}
          onPress={() => setActiveTab('users')}
        >
          <Icon 
            name="people" 
            size={20} 
            color={activeTab === 'users' ? '#fff' : '#1E88E5'} 
          />
          <Text style={[styles.tabText, activeTab === 'users' && styles.activeTabText]}>
            Users
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'months' && styles.activeTab]}
          onPress={() => setActiveTab('months')}
        >
          <Icon 
            name="calendar-today" 
            size={20} 
            color={activeTab === 'months' ? '#fff' : '#1E88E5'} 
          />
          <Text style={[styles.tabText, activeTab === 'months' && styles.activeTabText]}>
            By Month
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'bookings' ? (
        <>
          <View style={styles.bookingFilterContainer}>
            <TouchableOpacity
              style={[styles.bookingFilterButton, bookingFilter === 'all' && styles.activeBookingFilter]}
              onPress={() => setBookingFilter('all')}
            >
              <Text style={[styles.bookingFilterText, bookingFilter === 'all' && styles.activeBookingFilterText]}>
                All
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.bookingFilterButton, bookingFilter === 'bookings' && styles.activeBookingFilter]}
              onPress={() => setBookingFilter('bookings')}
            >
              <Text style={[styles.bookingFilterText, bookingFilter === 'bookings' && styles.activeBookingFilterText]}>
                Bookings
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.bookingFilterButton, bookingFilter === 'returns' && styles.activeBookingFilter]}
              onPress={() => setBookingFilter('returns')}
            >
              <Icon name="track-changes" size={16} color={bookingFilter === 'returns' ? '#fff' : '#1E88E5'} style={{ marginRight: 6 }} />
              <Text style={[styles.bookingFilterText, bookingFilter === 'returns' && styles.activeBookingFilterText]}>
                Returned Cars
              </Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={[...bookings, ...returnedCars].filter(item => 
              (bookingFilter === 'all' || 
                (bookingFilter === 'bookings' && !item.isReturned) ||
                (bookingFilter === 'returns' && item.isReturned)) &&
              (
                item.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                item.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                item.cnic?.includes(searchQuery) ||
                item.brand?.toLowerCase().includes(searchQuery.toLowerCase())
              )
            )}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            refreshing={refreshing}
            onRefresh={handleRefresh}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Icon name="history" size={50} color="#BBDEFB" />
                <Text style={styles.emptyText}>No booking history yet</Text>
                <Text style={styles.emptySubtext}>Your upcoming and past bookings will appear here</Text>
              </View>
            }
          />
        </>
      ) : activeTab === 'users' ? (
        renderUsersTab()
      ) : (
        renderMonthsTab()
      )}

      {/* Add User Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={addUserModalVisible}
        onRequestClose={() => setAddUserModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <ScrollView contentContainerStyle={styles.modalContent}>
              <LinearGradient
                colors={['#4CAF50', '#2E7D32']}
                style={styles.modalHeader}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <View style={styles.modalHeaderContent}>
                  <Icon name="person-add" size={24} color="#fff" />
                  <Text style={styles.modalTitle}>Add New Customer</Text>
                </View>
                <TouchableOpacity 
                  onPress={() => setAddUserModalVisible(false)}
                  style={styles.closeIcon}
                >
                  <Icon name="close" size={24} color="#fff" />
                </TouchableOpacity>
              </LinearGradient>

              <View style={styles.formSection}>
                <Text style={styles.sectionTitle}>CUSTOMER INFORMATION</Text>
                
                <View style={styles.imagePickerContainer}>
                  {newUser.image ? (
                    <ImageBackground
                      source={{ uri: newUser.image }}
                      style={styles.imagePreview}
                      resizeMode="cover"
                    >
                      <TouchableOpacity 
                        style={styles.changeImageButton}
                        onPress={() => pickImage('user')}
                      >
                        <Icon name="edit" size={20} color="#fff" />
                      </TouchableOpacity>
                    </ImageBackground>
                  ) : (
                    <TouchableOpacity 
                      style={styles.addImageButton}
                      onPress={() => pickImage('user')}
                    >
                      <Icon name="add-a-photo" size={30} color="#757575" />
                      <Text style={styles.addImageText}>Add Photo</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Full Name *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter full name"
                    value={newUser.fullName}
                    onChangeText={(text) => setNewUser({...newUser, fullName: text})}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Email *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter email"
                    keyboardType="email-address"
                    value={newUser.email}
                    onChangeText={(text) => setNewUser({...newUser, email: text})}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Phone Number</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter phone number"
                    keyboardType="phone-pad"
                    value={newUser.phone}
                    onChangeText={(text) => setNewUser({...newUser, phone: text})}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>CNIC *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter CNIC without dashes"
                    keyboardType="numeric"
                    value={newUser.cnic}
                    onChangeText={(text) => setNewUser({...newUser, cnic: text})}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>CNIC Image *</Text>
                  {newUser.cnicImage ? (
                    <ImageBackground
                      source={{ uri: newUser.cnicImage }}
                      style={styles.cnicImagePreview}
                      resizeMode="contain"
                    >
                      <TouchableOpacity 
                        style={styles.changeImageButton}
                        onPress={() => pickImage('cnic')}
                      >
                        <Icon name="edit" size={20} color="#fff" />
                      </TouchableOpacity>
                    </ImageBackground>
                  ) : (
                    <TouchableOpacity 
                      style={styles.addCnicImageButton}
                      onPress={() => pickImage('cnic')}
                    >
                      <Icon name="add-a-photo" size={30} color="#757575" />
                      <Text style={styles.addImageText}>Add CNIC Image</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Gender</Text>
                  <Picker
                    selectedValue={newUser.gender}
                    style={styles.picker}
                    onValueChange={(itemValue) => setNewUser({...newUser, gender: itemValue})}
                  >
                    <Picker.Item label="Male" value="male" />
                    <Picker.Item label="Female" value="female" />
                    <Picker.Item label="Other" value="other" />
                  </Picker>
                </View>
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.saveButton}
              onPress={addNewUser}
            >
              <LinearGradient
                colors={['#4CAF50', '#2E7D32']}
                style={styles.saveButtonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={styles.saveButtonText}>SAVE CUSTOMER</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* New Booking Modal */}
     <Modal
  animationType="slide"
  transparent={true}
  visible={newBookingModalVisible}
  onRequestClose={() => setNewBookingModalVisible(false)}
>
  <View style={styles.modalOverlay}>
    <View style={styles.modalContainer}>
      <ScrollView contentContainerStyle={styles.modalContent}>
        <LinearGradient
          colors={['#FF9800', '#F57C00']}
          style={styles.modalHeader}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <View style={styles.modalHeaderContent}>
            <Icon name="directions-car" size={24} color="#fff" />
            <Text style={styles.modalTitle}>Create New Booking</Text>
          </View>
          <TouchableOpacity 
            onPress={() => setNewBookingModalVisible(false)}
            style={styles.closeIcon}
          >
            <Icon name="close" size={24} color="#fff" />
          </TouchableOpacity>
        </LinearGradient>

        <View style={styles.formSection}>
          <Text style={styles.sectionTitle}>CUSTOMER INFORMATION</Text>
          
          {newBooking.userId && (
            <View style={styles.userInfoSection}>
              {selectedUser ? (
                <>
                  {selectedUser.image ? (
                    <Image source={{ uri: selectedUser.image }} style={styles.userImage} />
                  ) : (
                    <View style={[styles.userImage, styles.userImagePlaceholder]}>
                      <Icon name="person" size={30} color="#fff" />
                    </View>
                  )}
                  <View style={styles.userDetails}>
                    <Text style={styles.userName}>{selectedUser.fullName}</Text>
                    <Text style={styles.userEmail}>{selectedUser.email}</Text>
                    <Text style={styles.userCnic}>CNIC: {selectedUser.cnic}</Text>
                  </View>
                </>
              ) : (
                <Text style={styles.noUserText}>No user selected</Text>
              )}
            </View>
          )}

          <View style={styles.formGroup}>
            <Text style={styles.label}>Select Car *</Text>
            <TouchableOpacity
              style={styles.carSelectButton}
              onPress={() => setCarSelectionModalVisible(true)}
            >
              <Text style={styles.carSelectText}>
                {selectedCar ? `${selectedCar.brand} ${selectedCar.model}` : 'Tap to select car'}
              </Text>
              <Icon name="arrow-forward-ios" size={16} color="#757575" />
            </TouchableOpacity>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Start Date *</Text>
            <TouchableOpacity 
              style={styles.dateInput}
              onPress={() => setShowStartDatePicker(true)}
            >
              <Icon name="event" size={20} color="#757575" />
              <Text style={styles.dateText}>
                {moment(newBooking.startDate).format('DD MMM YYYY, hh:mm A')}
              </Text>
            </TouchableOpacity>
            {showStartDatePicker && (
              <DateTimePicker
                value={newBooking.startDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={handleStartDateChange}
              />
            )}
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>End Date *</Text>
            <TouchableOpacity 
              style={styles.dateInput}
              onPress={() => setShowEndDatePicker(true)}
            >
              <Icon name="event" size={20} color="#757575" />
              <Text style={styles.dateText}>
                {moment(newBooking.endDate).format('DD MMM YYYY, hh:mm A')}
              </Text>
            </TouchableOpacity>
            {showEndDatePicker && (
              <DateTimePicker
                value={newBooking.endDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={handleEndDateChange}
              />
            )}
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Need Driver?</Text>
            <View style={styles.switchContainer}>
              <TouchableOpacity
                style={[
                  styles.switchOption,
                  newBooking.needDriver && styles.switchOptionActive
                ]}
                onPress={() => setNewBooking({...newBooking, needDriver: true})}
              >
                <Text style={[
                  styles.switchText,
                  newBooking.needDriver && styles.switchTextActive
                ]}>
                  Yes
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.switchOption,
                  !newBooking.needDriver && styles.switchOptionActive
                ]}
                onPress={() => setNewBooking({...newBooking, needDriver: false})}
              >
                <Text style={[
                  styles.switchText,
                  !newBooking.needDriver && styles.switchTextActive
                ]}>
                  No
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>

      <TouchableOpacity
        style={styles.saveButton}
        onPress={createBooking}
      >
        <LinearGradient
          colors={['#FF9800', '#F57C00']}
          style={styles.saveButtonGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <Text style={styles.saveButtonText}>CREATE BOOKING</Text>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  </View>
</Modal>
      {/* Car Selection Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={carSelectionModalVisible}
        onRequestClose={() => setCarSelectionModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <LinearGradient
              colors={['#1E88E5', '#0D47A1']}
              style={styles.modalHeader}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <View style={styles.modalHeaderContent}>
                <Icon name="directions-car" size={24} color="#fff" />
                <Text style={styles.modalTitle}>Select Car</Text>
              </View>
              <TouchableOpacity 
                onPress={() => setCarSelectionModalVisible(false)}
                style={styles.closeIcon}
              >
                <Icon name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </LinearGradient>

            <FlatList
              data={cars.filter(car => !bookings.some(b => b.carId === car.id && !b.isReturned))}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.carList}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.carListItem}
                  onPress={() => {
                    setSelectedCar(item);
                    setNewBooking({...newBooking, carId: item.id});
                    setCarSelectionModalVisible(false);
                  }}
                >
                  {item.mainImage ? (
                    <Image source={{ uri: item.mainImage }} style={styles.carListImage} />
                  ) : (
                    <View style={styles.carListImagePlaceholder}>
                      <Icon name="directions-car" size={30} color="#1E88E5" />
                    </View>
                  )}
                  <View style={styles.carListDetails}>
                    <Text style={styles.carListName}>{item.brand} {item.model}</Text>
                    <Text style={styles.carListPrice}>Rs {item.price}</Text>
                    <Text style={styles.carListYear}>{item.year}</Text>
                  </View>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Confirm Booking Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={confirmBookingModalVisible}
        onRequestClose={() => setConfirmBookingModalVisible(false)}
      >
        <View style={styles.confirmModalOverlay}>
          <View style={styles.confirmModalContainer}>
            <View style={styles.confirmModalIconContainer}>
              <Icon name="check-circle" size={40} color="#4CAF50" />
            </View>
            <Text style={styles.confirmModalTitle}>Confirm Booking</Text>
            
            <View style={styles.bookingSummary}>
              <Text style={styles.summaryText}>
                <Text style={styles.summaryLabel}>Customer:</Text> {selectedUser?.fullName}
              </Text>
              <Text style={styles.summaryText}>
                <Text style={styles.summaryLabel}>Car:</Text> {selectedCar?.brand} {selectedCar?.model}
              </Text>
              <Text style={styles.summaryText}>
                <Text style={styles.summaryLabel}>Dates:</Text> {moment(newBooking.startDate).format('DD MMM')} - {moment(newBooking.endDate).format('DD MMM YYYY')}
              </Text>
              <Text style={styles.summaryText}>
                <Text style={styles.summaryLabel}>Driver:</Text> {newBooking.needDriver ? 'Yes' : 'No'}
              </Text>
              <Text style={styles.summaryText}>
                <Text style={styles.summaryLabel}>Total Price:</Text> Rs {selectedCar?.price}
              </Text>
              <Text style={styles.summaryHighlight}>
                <Text style={styles.summaryLabel}>Advance Payment (30%):</Text> Rs {Math.floor(parseInt(selectedCar?.price || '0') * 0.3)}
              </Text>
            </View>

            <Text style={styles.confirmModalText}>
              Please confirm that the customer has paid the advance amount of Rs {Math.floor(parseInt(selectedCar?.price || '0') * 0.3)}
            </Text>
            
            <View style={styles.confirmModalButtons}>
              <TouchableOpacity
                style={[styles.confirmModalButton, styles.cancelButton]}
                onPress={() => setConfirmBookingModalVisible(false)}
              >
                <Text style={styles.confirmModalButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.confirmModalButton, styles.confirmButton]}
                onPress={confirmBooking}
              >
                <Text style={styles.confirmModalButtonText}>Confirm Booking</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Booking Details Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <ScrollView contentContainerStyle={styles.modalContent}>
              {selectedBooking && (
                <>
                  <LinearGradient
                    colors={['#1E88E5', '#0D47A1']}
                    style={styles.modalHeader}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                  >
                    <View style={styles.modalHeaderContent}>
                      <Icon name="receipt" size={24} color="#fff" />
                      <Text style={styles.modalTitle}>Booking Details</Text>
                    </View>
                    <TouchableOpacity 
                      onPress={() => setModalVisible(false)}
                      style={styles.closeIcon}
                    >
                      <Icon name="close" size={24} color="#fff" />
                    </TouchableOpacity>
                  </LinearGradient>
                  
                  <View style={styles.carImageContainer}>
                    {selectedBooking.carImage ? (
                      <Image
                        source={{ uri: selectedBooking.carImage }}
                        style={styles.carDetailImage}
                      />
                    ) : (
                      <View style={styles.carImagePlaceholder}>
                        <Icon name="directions-car" size={60} color="#1E88E5" />
                      </View>
                    )}

                    <Text style={styles.carModelText}>
                      {selectedBooking.carName || `${selectedBooking.brand} ${selectedBooking.model}` || 'Booked Car'}
                    </Text>
                    <View style={[styles.statusContainer, { backgroundColor: `${selectedBooking.status.color}20` }]}>
                      <Icon 
                        name={selectedBooking.status.icon} 
                        size={20} 
                        color={selectedBooking.status.color} 
                      />
                      <Text style={[styles.statusText, { color: selectedBooking.status.color }]}>
                        {selectedBooking.status.text}
                      </Text>
                    </View>
                  </View>
                  
                  <View style={styles.detailSection}>
                    <Text style={styles.sectionTitle}>CUSTOMER INFORMATION</Text>
                    <View style={styles.userProfileContainer}>
                      {selectedBooking.image ? (
                        <Image source={{ uri: selectedBooking.image }} style={styles.userProfileImage} />
                      ) : (
                        <View style={styles.userProfilePlaceholder}>
                          <Icon name="person" size={30} color="#fff" />
                        </View>
                      )}
                      <View style={styles.userProfileInfo}>
                        <Text style={styles.userProfileName}>{selectedBooking.fullName || selectedBooking.userName || 'Unknown User'}</Text>
                        <Text style={styles.userProfileEmail}>{selectedBooking.email || 'N/A'}</Text>
                      </View>
                    </View>
                    <DetailRow icon="phone" label="Phone" value={selectedBooking.phone} />
                    <DetailRow icon="credit-card" label="CNIC" value={selectedBooking.cnic} />
                    {selectedBooking.cnicImage && (
                      <View style={styles.cnicImageContainer}>
                        <Text style={styles.cnicImageLabel}>CNIC Image:</Text>
                        <Image 
                          source={{ uri: selectedBooking.cnicImage }} 
                          style={styles.cnicImage} 
                          resizeMode="contain"
                        />
                      </View>
                    )}
                  </View>
                  
                  <View style={styles.detailSection}>
                    <Text style={styles.sectionTitle}>BOOKING INFORMATION</Text>
                    <DetailRow icon="schedule" label="Booked At" value={selectedBooking.formattedBookingTime} />
                    <DetailRow icon="date-range" label="Start Date" value={selectedBooking.formattedStartDate} />
                    <DetailRow icon="date-range" label="End Date" value={selectedBooking.formattedEndDate} />
                    <DetailRow icon="directions-car" label="Car ID" value={selectedBooking.carId} />
                  </View>
                  
                  <View style={styles.detailSection}>
                    <Text style={styles.sectionTitle}>CAR DETAILS</Text>
                    <DetailRow icon="model-training" label="Model" value={selectedBooking.model} />
                    <DetailRow icon="branding-watermark" label="Brand" value={selectedBooking.brand} />
                    <DetailRow icon="calendar-today" label="Year" value={selectedBooking.year} />
                    <DetailRow icon="airline-seat-recline-normal" label="Seats" value={selectedBooking.seats} />
                    <DetailRow icon="settings" label="Transmission" value={selectedBooking.transmission} />
                  </View>
                  
                  <View style={styles.detailSection}>
                    <Text style={styles.sectionTitle}>PAYMENT DETAILS</Text>
                    <DetailRow icon="attach-money" label="Paid Amount" value={`Rs ${selectedBooking.paidAmount || '0'}`} isPrice />
                    <DetailRow icon="money-off" label="Remaining" value={`Rs ${selectedBooking.remainingAmount || '0'}`} isPrice />
                    <DetailRow 
                      icon="person" 
                      label="Driver Needed" 
                      value={selectedBooking.needDriver ? 'Yes' : 'No'} 
                    />
                  </View>

                  {!selectedBooking.isReturned && (
                    <>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 }}>
                        <TouchableOpacity
                          style={[styles.trackButton, { marginRight: 8 }]}
                          onPress={async () => {
                            try {
                              // Fetch booking from DB
                              const bookingRes = await fetch(`https://car-rental-60102-default-rtdb.firebaseio.com/bookings/${selectedBooking.id}.json`);
                              const bookingData = await bookingRes.json();
                              const carId = bookingData?.carId || selectedBooking.carId;
                              // Fetch car from DB
                              const carRes = await fetch(`https://car-rental-60102-default-rtdb.firebaseio.com/cars/${carId}.json`);
                              const carData = await carRes.json();
                              if (carData && carData.tracker === true) {
                                navigation.navigate('Track', {
                                  carId: carId,
                                  bookingId: selectedBooking.id,
                                });
                              } else {
                                setShowNoTrackerAlert(true);
                              }
                            } catch (e) {
                              setShowNoTrackerAlert(true);
                            }
                          }}
                        >
                          <Icon name="track-changes" size={18} color="#fff" style={{ marginRight: 6 }} />
                          <Text style={styles.trackButtonText}>Track Now</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.returnButton, { flex: 1 }]}
                          onPress={() => {
                            setReturnModalVisible(true);
                            setModalVisible(false);
                          }}
                        >
                          <Icon name="directions-car" size={20} color="#fff" style={styles.returnButtonIcon} />
                          <Text style={styles.returnButtonText}>RETURN CAR</Text>
                        </TouchableOpacity>
                      </View>

                      <TouchableOpacity
                        style={styles.cancelBookingButton}
                        onPress={() => {
                          Alert.alert(
                            'Confirm Cancellation',
                            'Are you sure you want to cancel this booking?',
                            [
                              {
                                text: 'No',
                                style: 'cancel'
                              },
                              {
                                text: 'Yes',
                                onPress: () => {
                                  cancelBooking(selectedBooking.id);
                                  setModalVisible(false);
                                }
                              }
                            ]
                          );
                        }}
                      >
                        <Icon name="cancel" size={20} color="#fff" style={styles.returnButtonIcon} />
                        <Text style={styles.returnButtonText}>CANCEL BOOKING</Text>
                      </TouchableOpacity>
                    </>
                  )}

                  {selectedBooking.isReturned && (
                    <View style={[styles.statusContainer, { backgroundColor: '#E8F5E9' }]}>
                      <Text style={[styles.statusText, { color: '#43A047', fontWeight: 'bold', fontSize: 15 }]}>This car has been returned</Text>
                    </View>
                  )}
                </>
              )}
            </ScrollView>
            
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setModalVisible(false)}
            >
              <LinearGradient
                colors={['#1E88E5', '#0D47A1']}
                style={styles.closeButtonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={styles.closeButtonText}>CLOSE DETAILS</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Return Car Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={returnModalVisible}
        onRequestClose={() => setReturnModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.returnModalContainer}>
            <ScrollView contentContainerStyle={styles.returnModalContent}>
              <LinearGradient
                colors={['#1E88E5', '#0D47A1']}
                style={styles.modalHeader}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <View style={styles.modalHeaderContent}>
                  <Icon name="directions-car" size={24} color="#fff" />
                  <Text style={styles.modalTitle}>Car Return Process</Text>
                </View>
                <TouchableOpacity 
                  onPress={() => {
                    setReturnModalVisible(false);
                    setModalVisible(true);
                  }}
                  style={styles.closeIcon}
                >
                  <Icon name="close" size={24} color="#fff" />
                </TouchableOpacity>
              </LinearGradient>

              {selectedBooking && (
                <>
                  <View style={styles.returnSection}>
                    <Text style={styles.sectionTitle}>PAYMENT STATUS</Text>
                    <View style={styles.paymentStatusContainer}>
                      <TouchableOpacity
                        style={[
                          styles.paymentStatusButton,
                          paymentStatus === 'pending' && styles.paymentStatusButtonActive
                        ]}
                        onPress={() => setPaymentStatus('pending')}
                      >
                        <Text style={[
                          styles.paymentStatusText,
                          paymentStatus === 'pending' && styles.paymentStatusTextActive
                        ]}>
                          Pending
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.amountDetails}>
                      <DetailRow icon="attach-money" label="Paid Amount" value={`Rs ${selectedBooking.paidAmount || '0'}`} isPrice />
                      <DetailRow icon="money-off" label="Remaining Amount" value={`Rs ${selectedBooking.remainingAmount || '0'}`} isPrice />
                      <DetailRow icon="account-balance-wallet" label="Total Amount" 
                        value={`Rs ${(parseInt(selectedBooking.paidAmount || '0') + parseInt(selectedBooking.remainingAmount || '0')).toString()}`} 
                        isPrice 
                      />
                    </View>
                  </View>

                  <View style={styles.returnSection}>
                    <Text style={styles.sectionTitle}>DAMAGE REPORT</Text>
                    <TextInput
                      style={styles.textInput}
                      placeholder="Describe any damages..."
                      multiline
                      numberOfLines={4}
                      value={damageReport}
                      onChangeText={setDamageReport}
                    />
                  </View>

                  <View style={styles.returnSection}>
                    <Text style={styles.sectionTitle}>RETURN NOTES</Text>
                    <TextInput
                      style={styles.textInput}
                      placeholder="Additional notes about the return..."
                      multiline
                      numberOfLines={4}
                      value={returnNotes}
                      onChangeText={setReturnNotes}
                    />
                  </View>

                  <TouchableOpacity
                    style={styles.confirmButton}
                    onPress={() => setConfirmModalVisible(true)}
                  >
                    <LinearGradient
                      colors={['#1E88E5', '#0D47A1']}
                      style={styles.confirmButtonGradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                    >
                      <Text style={styles.confirmButtonText}>PROCEED TO RETURN</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Confirmation Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={confirmModalVisible}
        onRequestClose={() => setConfirmModalVisible(false)}
      >
        <View style={styles.confirmModalOverlay}>
          <View style={styles.confirmModalContainer}>
            <View style={styles.confirmModalIconContainer}>
              <Icon name="warning" size={40} color="#FFC107" />
            </View>
            <Text style={styles.confirmModalTitle}>Confirm Return</Text>
            <Text style={styles.confirmModalText}>
              Are you sure all dues are clear and the car is safely returned?
            </Text>
            
            <View style={styles.confirmModalButtons}>
              <TouchableOpacity
                style={[styles.confirmModalButton, styles.cancelButton]}
                onPress={() => setConfirmModalVisible(false)}
              >
                <Text style={styles.confirmModalButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.confirmModalButton, styles.confirmReturnButton]}
                onPress={handleReturnCar}
              >
                <Text style={styles.confirmModalButtonText}>Yes, Return</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* User Bookings Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={userBookingsModalVisible}
        onRequestClose={() => setUserBookingsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <ScrollView contentContainerStyle={styles.modalContent}>
              {selectedUser && (
                <>
                  <LinearGradient
                    colors={['#1E88E5', '#0D47A1']}
                    style={styles.modalHeader}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                  >
                    <View style={styles.modalHeaderContent}>
                      <Icon name="history" size={24} color="#fff" />
                      <Text style={styles.modalTitle}>
                        {selectedUser.fullName || selectedUser.userName || 'User'}'s Bookings
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => setUserBookingsModalVisible(false)}
                      style={styles.closeIcon}
                    >
                      <Icon name="close" size={24} color="#fff" />
                    </TouchableOpacity>
                  </LinearGradient>

                  <View style={styles.userProfileSection}>
                    {selectedUser.image ? (
                      <Image source={{ uri: selectedUser.image }} style={styles.userProfileImageLarge} />
                    ) : (
                      <View style={styles.userProfilePlaceholderLarge}>
                        <Icon name="person" size={40} color="#fff" />
                      </View>
                    )}
                    <Text style={styles.userProfileNameLarge}>{selectedUser.fullName || selectedUser.userName || 'Unknown User'}</Text>
                    <View style={styles.userProfileDetails}>
                      <DetailRow icon="email" label="Email" value={selectedUser.email} />
                      <DetailRow icon="phone" label="Phone" value={selectedUser.phone} />
                      <DetailRow icon="credit-card" label="CNIC" value={selectedUser.cnic} />
                      {selectedUser.cnicImage && (
                        <View style={styles.cnicImageContainer}>
                          <Text style={styles.cnicImageLabel}>CNIC Image:</Text>
                          <Image 
                            source={{ uri: selectedUser.cnicImage }} 
                            style={styles.cnicImage} 
                            resizeMode="contain"
                          />
                        </View>
                      )}
                    </View>
                  </View>

                  <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>Current Bookings</Text>
                    {bookings.filter(b => b.userId === selectedUser.id && !b.isReturned).length === 0 ? (
                      <Text style={styles.emptySubtext}>No current bookings</Text>
                    ) : (
                      bookings
                        .filter(b => b.userId === selectedUser.id && !b.isReturned)
                        .map(b => (
                          <View key={b.id} style={styles.userBookingCard}>
                            {b.carImage ? (
                              <Image source={{ uri: b.carImage }} style={styles.bookingCarImage} />
                            ) : (
                              <View style={styles.bookingCarPlaceholder}>
                                <Icon name="directions-car" size={30} color="#1E88E5" />
                              </View>
                            )}
                            <View style={styles.bookingInfo}>
                              <Text style={styles.bookingCarName}>
                                {b.carName || `${b.brand} ${b.model}` || 'Booked Car'}
                              </Text>
                              <Text style={styles.bookingDates}>
                                {b.formattedStartDate} - {b.formattedEndDate}
                              </Text>
                              <View style={styles.priceTag}>
                                <Text style={styles.priceTagText}>
                                  Rs {parseInt(b.paidAmount || '0') + parseInt(b.remainingAmount || '0')}
                                </Text>
                              </View>
                            </View>
                          </View>
                        ))
                    )}
                  </View>

                  <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>Returned Cars</Text>
                    {returnedCars.filter(r => r.userId === selectedUser.id).length === 0 ? (
                      <Text style={styles.emptySubtext}>No returned cars</Text>
                    ) : (
                      returnedCars
                        .filter(r => r.userId === selectedUser.id)
                        .map(r => (
                          <View key={r.id} style={styles.userBookingCard}>
                            {r.carImage ? (
                              <Image source={{ uri: r.carImage }} style={styles.bookingCarImage} />
                            ) : (
                              <View style={styles.bookingCarPlaceholder}>
                                <Icon name="directions-car" size={30} color="#1E88E5" />
                              </View>
                            )}
                            <View style={styles.bookingInfo}>
                              <Text style={styles.bookingCarName}>
                                {r.carName || `${r.brand} ${r.model}` || 'Booked Car'}
                              </Text>
                              <Text style={styles.bookingDates}>
                                Returned on: {r.formattedBookingTime}
                              </Text>
                              <View style={styles.priceTag}>
                                <Text style={styles.priceTagText}>
                                  Rs {parseInt(r.paidAmount || '0') + parseInt(r.remainingAmount || '0')}
                                </Text>
                              </View>
                            </View>
                          </View>
                        ))
                    )}
                  </View>
                </>
              )}
            </ScrollView>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setUserBookingsModalVisible(false)}
            >
              <LinearGradient
                colors={['#1E88E5', '#0D47A1']}
                style={styles.closeButtonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={styles.closeButtonText}>CLOSE</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <AwesomeAlert
        show={showNoTrackerAlert}
        showProgress={false}
        title="Tracker Not Installed"
        message="Tracker is not installed on this car."
        closeOnTouchOutside={true}
        closeOnHardwareBackPress={true}
        showConfirmButton={true}
        confirmText="OK"
        confirmButtonColor="#1E88E5"
        onConfirmPressed={() => setShowNoTrackerAlert(false)}
      />
    </View>
  );
};

const DetailRow = ({ icon, label, value, isPrice = false }) => (
  <View style={styles.detailRow}>
    <View style={styles.detailIconContainer}>
      <Icon name={icon} size={18} color="#64B5F6" />
    </View>
    <Text style={styles.detailLabel}>{label}:</Text>
    <Text style={[styles.detailValue, isPrice && styles.priceValue]}>
      {value || 'N/A'}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F8FB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 22,
    paddingTop: Platform.OS === 'ios' ? 54 : 22,
    height: Platform.OS === 'ios' ? 104 : 84,
    backgroundColor: '#1E88E5',
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    shadowColor: '#1E88E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    letterSpacing: 0.5,
    textShadowColor: '#1976D2',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  refreshButton: {
    padding: 7,
    backgroundColor: '#1976D2',
    borderRadius: 8,
    shadowColor: '#1976D2',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F4F8FB',
  },
  loadingText: {
    marginTop: 15,
    color: '#1E88E5',
    fontSize: 17,
    fontWeight: '500',
  },
  list: {
    padding: 18,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 36,
    backgroundColor: '#fff',
    borderRadius: 16,
    margin: 18,
    shadowColor: '#90CAF9',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.10,
    shadowRadius: 6,
    elevation: 2,
  },
  emptyText: {
    fontSize: 21,
    color: '#1E88E5',
    marginTop: 15,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 15,
    color: '#90CAF9',
    marginTop: 7,
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#1976D2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#E3F2FD',
  },
  carImage: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    marginBottom: 14,
    backgroundColor: '#E3F2FD',
  },
  carIcon: {
    width: '100%',
    height: 150,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    marginBottom: 14,
  },
  cardHeaderStyled: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  carNameStyled: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#0D47A1',
    textShadowColor: '#B3E5FC',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    letterSpacing: 0.5,
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 7,
    backgroundColor: '#E3F2FD',
    overflow: 'hidden',
    maxWidth: 170,
  },
  statusBadgeStyledPro: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderWidth: 1.5,
    marginLeft: 8,
    backgroundColor: '#E3F2FD',
    shadowColor: '#2196F3',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 4,
    transform: [{ scale: 1.04 }],
    maxWidth: 120,
  },
  statusTextStyledPro: {
    fontSize: 15,
    fontWeight: 'bold',
    marginLeft: 2,
    letterSpacing: 0.2,
    textShadowColor: '#fff',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  cardFooterStyled: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  dateContainerStyled: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  bookingDatesStyled: {
    fontSize: 15,
    color: '#757575',
    marginLeft: 5,
    flexShrink: 1,
    flexWrap: 'wrap',
    fontWeight: '500',
  },
  priceBadgeStyled: {
    backgroundColor: '#1E88E5',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
    minWidth: 80,
    maxWidth: 130,
    shadowColor: '#1E88E5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.13,
    shadowRadius: 3,
    elevation: 2,
  },
  priceTextStyled: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  trackButton: {
    backgroundColor: '#1E88E5',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    elevation: 3,
  },  
  trackButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  userCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  userAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#1E88E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    overflow: 'hidden',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0D47A1',
  },
  userEmail: {
    fontSize: 14,
    color: '#757575',
  },
  userStats: {
    flexDirection: 'row',
    marginTop: 5,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 15,
  },
  statText: {
    fontSize: 12,
    color: '#757575',
    marginLeft: 4,
  },
  userActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  userActionButton: {
    flex: 1,
    padding: 10,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  viewButton: {
    backgroundColor: '#1E88E5',
  },
  deleteButton: {
    backgroundColor: '#F44336',
  },
  bookingButton: {
    backgroundColor: '#4CAF50',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 25,
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginHorizontal: 15,
    marginTop: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#212121',
  },
  clearSearchButton: {
    padding: 5,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 15,
    marginBottom: 10,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#E3F2FD',
  },
  tabButton: {
    flex: 1,
    padding: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  activeTab: {
    backgroundColor: '#1E88E5',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E88E5',
    marginLeft: 8,
  },
  activeTabText: {
    color: '#fff',
  },
  bookingFilterContainer: {
    flexDirection: 'row',
    marginHorizontal: 15,
    marginBottom: 10,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#E3F2FD',
  },
  bookingFilterButton: {
    flex: 1,
    padding: 10,
    alignItems: 'center',
  },
  activeBookingFilter: {
    backgroundColor: '#1E88E5',
  },
  bookingFilterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E88E5',
  },
  activeBookingFilterText: {
    color: '#fff',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: '90%',
    maxHeight: '90%',
    overflow: 'hidden',
  },
  returnModalContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: '90%',
    maxHeight: '80%',
    overflow: 'hidden',
  },
  modalHeader: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginLeft: 10,
  },
  closeIcon: {
    padding: 4,
  },
  modalContent: {
    padding: 16,
  },
  returnModalContent: {
    padding: 16,
  },
  carImageContainer: {
    marginBottom: 16,
    alignItems: 'center',
  },
  carDetailImage: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    marginBottom: 8,
  },
  carImagePlaceholder: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  carModelText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0D47A1',
    textAlign: 'center',
    marginBottom: 8,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 16,
    alignSelf: 'center',
  },
  detailSection: {
    marginBottom: 16,
  },
  returnSection: {
    marginBottom: 20,
  },
  amountDetails: {
    marginVertical: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#757575',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  userProfileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  userProfileImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 12,
  },
  userProfilePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#1E88E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  userProfileInfo: {
    flex: 1,
  },
  userProfileName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0D47A1',
    marginBottom: 4,
  },
  userProfileEmail: {
    fontSize: 14,
    color: '#757575',
  },
  userProfileSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  userProfileImageLarge: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 10,
  },
  userProfilePlaceholderLarge: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#1E88E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  userProfileNameLarge: {
    fontSize: 20,
    fontWeight: '600',
    color: '#0D47A1',
    marginBottom: 5,
  },
  userProfileDetails: {
    width: '100%',
    marginTop: 10,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  detailIconContainer: {
    width: 24,
    alignItems: 'center',
    marginRight: 8,
  },
  detailLabel: {
    fontSize: 14,
    color: '#757575',
    marginRight: 8,
    width: 120,
  },
  detailValue: {
    fontSize: 14,
    color: '#212121',
    fontWeight: '500',
    flex: 1,
  },
  priceValue: {
    color: '#1E88E5',
    fontWeight: 'bold',
  },
  closeButton: {
    width: '100%',
  },
  closeButtonGradient: {
    padding: 16,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  returnButton: {
    backgroundColor: '#4CAF50',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    elevation: 3,
  },
  overdueReturnButton: {
    backgroundColor: '#F44336',
  },
  returnButtonIcon: {
    marginRight: 10,
  },
  returnButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  paymentStatusContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  paymentStatusButton: {
    flex: 1,
    padding: 12,
    borderWidth: 1,
    borderColor: '#BBDEFB',
    alignItems: 'center',
    marginHorizontal: 4,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
  },
  paymentStatusButtonActive: {
    backgroundColor: '#1E88E5',
    borderColor: '#1E88E5',
  },
  paymentStatusText: {
    color: '#757575',
    fontWeight: '500',
  },
  paymentStatusTextActive: {
    color: '#fff',
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    minHeight: 100,
    textAlignVertical: 'top',
    backgroundColor: '#FAFAFA',
  },
  confirmButton: {
    width: '100%',
    marginTop: 16,
  },
  confirmButtonGradient: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  confirmModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmModalContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: '80%',
    padding: 20,
    alignItems: 'center',
  },
  confirmModalIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFF8E1',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  confirmModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0D47A1',
    marginBottom: 10,
    textAlign: 'center',
  },
  confirmModalText: {
    fontSize: 16,
    color: '#424242',
    marginBottom: 20,
    textAlign: 'center',
  },
  confirmModalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  confirmModalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: '#E0E0E0',
  },
  confirmReturnButton: {
    backgroundColor: '#43A047',
  },
  confirmButton: {
    backgroundColor: '#4CAF50',
  },
  confirmModalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  sectionContainer: {
    marginBottom: 20,
  },
  userBookingCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: '#1E88E5',
  },
  bookingCarImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  bookingCarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  bookingInfo: {
    flex: 1,
  },
  bookingCarName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0D47A1',
    marginBottom: 4,
  },
  priceTag: {
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  priceTagText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E88E5',
  },
  monthContainer: {
    flex: 1,
    padding: 15,
  },
  monthPickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  pickerLabel: {
    fontSize: 16,
    color: '#0D47A1',
    marginRight: 10,
    fontWeight: '600',
  },
  monthPicker: {
    flex: 1,
    height: 50,
  },
  monthScrollView: {
    paddingBottom: 20,
  },
  monthCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0D47A1',
    marginBottom: 16,
    textAlign: 'center',
  },
  monthSection: {
    marginBottom: 16,
  },
  bookingItem: {
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
  },
  returnItem: {
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
  },
  bookingCarImageContainer: {
    marginRight: 12,
  },
  bookingText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#0D47A1',
  },
  bookingDate: {
    fontSize: 12,
    color: '#757575',
    marginTop: 4,
  },
  returnText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2E7D32',
  },
  returnDate: {
    fontSize: 12,
    color: '#757575',
    marginTop: 4,
  },
  noDataText: {
    fontSize: 14,
    color: '#757575',
    textAlign: 'center',
    padding: 16,
  },
  addButton: {
    marginHorizontal: 15,
    marginBottom: 10,
  },
  addButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  formSection: {
    marginBottom: 16,
  },
  imagePickerContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  imagePreview: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  changeImageButton: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addImageButton: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addImageText: {
    marginTop: 8,
    color: '#757575',
  },
  cnicImagePreview: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: 16,
    backgroundColor: '#f5f5f5',
  },
  addCnicImageButton: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    marginBottom: 16,
  },
  cnicImageContainer: {
    marginBottom: 16,
  },
  cnicImageLabel: {
    fontSize: 14,
    color: '#757575',
    marginBottom: 8,
  },
  cnicImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: '#757575',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#FAFAFA',
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#FAFAFA',
  },
  dateText: {
    fontSize: 16,
    marginLeft: 8,
  },
  picker: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    backgroundColor: '#FAFAFA',
  },
  saveButton: {
    width: '100%',
  },
  saveButtonGradient: {
    padding: 16,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  carList: {
    padding: 16,
  },
  carListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 12,
    backgroundColor: '#fff',
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  carListImage: {
    width: 80,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  carListImagePlaceholder: {
    width: 80,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  carListDetails: {
    flex: 1,
  },
  carListName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0D47A1',
  },
  carListPrice: {
    fontSize: 14,
    color: '#1E88E5',
    fontWeight: 'bold',
    marginTop: 4,
  },
  carListYear: {
    fontSize: 12,
    color: '#757575',
    marginTop: 4,
  },
  carSelectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#FAFAFA',
  },
  carSelectText: {
    fontSize: 16,
    color: '#212121',
  },
  userInfoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
  },
  userImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 12,
  },
  userImagePlaceholder: {
    backgroundColor: '#1E88E5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  userDetails: {
    flex: 1,
  },
  noUserText: {
    fontSize: 16,
    color: '#757575',
    textAlign: 'center',
  },
  switchContainer: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    overflow: 'hidden',
  },
  switchOption: {
    flex: 1,
    padding: 12,
    alignItems: 'center',
  },
  switchOptionActive: {
    backgroundColor: '#1E88E5',
  },
  switchText: {
    fontSize: 16,
    color: '#757575',
  },
  switchTextActive: {
    color: '#fff',
  },
  bookingSummary: {
    width: '100%',
    marginVertical: 16,
    padding: 16,
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
  },
  summaryText: {
    fontSize: 16,
    marginBottom: 8,
  },
  summaryLabel: {
    fontWeight: '600',
    color: '#0D47A1',
  },
  summaryHighlight: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E88E5',
    marginTop: 7,
  },
  statusBadgeStyled: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderWidth: 1.5,
    marginLeft: 8,
    backgroundColor: '#E3F2FD',
  },
  statusTextStyled: {
    fontSize: 13,
    fontWeight: 'bold',
    marginLeft: 2,
  },
});

export default HistoryScreen;