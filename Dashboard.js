import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PieChart } from "react-native-chart-kit";
import axios from 'axios';

const screenWidth = Dimensions.get("window").width;
const screenHeight = Dimensions.get("window").height;

const API_URL = "https://car-rental-60102-default-rtdb.firebaseio.com";
const TOTAL_EXPENSES = 3500000; 

const CarRentalDashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCard, setSelectedCard] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [pieChartData, setPieChartData] = useState([]);
  const [error, setError] = useState(null);
  const [returnCars, setReturnCars] = useState([]);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [feedbackData, setFeedbackData] = useState([]);
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [feedbackModalVisible, setFeedbackModalVisible] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [selectedBrand, setSelectedBrand] = useState(null); // for brand filter
  const [filteredFeedbacks, setFilteredFeedbacks] = useState([]); // for filtered feedbacks

  const calculateFinancials = (returnCarsData, bookingsData) => {
    const returnCarsIncome = returnCarsData.reduce(
      (sum, item) => sum + (item.paidAmount || 0) + (item.remainingAmount || 0),
      0
    );
    
    const bookingsIncome = bookingsData.reduce((sum, booking) => {
      const hasReturn = returnCarsData.some(rc => rc.bookingId === booking.id);
      if (!hasReturn && booking.paidAmount) {
        return sum + (booking.paidAmount || 0);
      }
      return sum;
    }, 0);
    
    const totalIncome = returnCarsIncome + bookingsIncome;
    const profitLoss = totalIncome - TOTAL_EXPENSES;
    
    return {
      totalIncome,
      profitLoss,
      returnCarsIncome,
      bookingsIncome
    };
  };

  const fetchData = async () => {
    try {
      setError(null);
      setRefreshing(true);
      
      const [
        bookingsRes,
        carsRes,
        usersRes,
        feedbacksRes,
        driversRes,
        paymentsRes,
        returnCarsRes,
      ] = await Promise.all([
        axios.get(`${API_URL}/bookings.json`),
        axios.get(`${API_URL}/cars.json`),
        axios.get(`${API_URL}/users.json`),
        axios.get(`${API_URL}/feedbacks.json`),
        axios.get(`${API_URL}/drivers.json`),
        axios.get(`${API_URL}/payments.json`),
        axios.get(`${API_URL}/returncar.json`),
      ]);

      const bookingsData = bookingsRes.data ? Object.entries(bookingsRes.data).map(([id, data]) => ({ id, ...data })) : [];
      const cars = carsRes.data ? Object.entries(carsRes.data).map(([id, data]) => ({ id, ...data })) : [];
      const users = usersRes.data ? Object.entries(usersRes.data).map(([id, data]) => ({ id, ...data })) : [];
      const feedbacks = feedbacksRes.data ? Object.values(feedbacksRes.data) : [];
      const drivers = driversRes.data ? Object.values(driversRes.data) : [];
      const payments = paymentsRes.data ? Object.values(paymentsRes.data) : [];
      
      const returnCarsData = returnCarsRes.data ? Object.entries(returnCarsRes.data).map(([id, data]) => ({ id, ...data })) : [];
      const processedReturnCars = returnCarsData.map(item => {
        const booking = bookingsData.find(b => b.id === item.bookingId);
        const user = users.find(u => u.email === (item.email || (booking && booking.email)));
        let car = cars.find(c => c.id === item.carId);
        if (!car && booking) {
          car = cars.find(c => c.id === booking.carId);
        }
        
        return {
          ...item,
          carName: item.carName || (car ? car.name : 'Unknown Car'),
          userName: user ? user.name : (item.email || 'Unknown User'),
          bookingId: item.bookingId || 'N/A',
          carId: item.carId || (booking ? booking.carId : 'N/A'),
          paidAmount: item.paidAmount || 0,
          remainingAmount: item.remainingAmount || 0,
          returnDate: item.returnDate || 'N/A',
          email: item.email || (booking ? booking.email : 'N/A'),
          startDate: booking?.startDate || 'N/A'
        };
      });

      setReturnCars(processedReturnCars);

      const processedBookings = bookingsData
        .filter(booking => {
          const hasReturn = returnCarsData.some(rc => rc.bookingId === booking.id);
          return !hasReturn && booking.paidAmount;
        })
        .map(booking => {
          const user = users.find(u => u.email === booking.email);
          const car = cars.find(c => c.id === booking.carId);
          
          return {
            ...booking,
            userName: user ? user.name : booking.email,
            carName: car ? car.name : 'Unknown Car',
            paidAmount: booking.paidAmount || 0,
            bookingDate: booking.date || 'N/A',
            startDate: booking.startDate || 'N/A',
            status: booking.status || 'Pending'
          };
        });

      setBookings(processedBookings);

      const { totalIncome, profitLoss, returnCarsIncome, bookingsIncome } = calculateFinancials(processedReturnCars, processedBookings);

      const totalBookings = bookingsData.length;
      const totalCars = cars.length;
      const totalUsers = users.length;
      const totalDrivers = drivers.length;
      const totalFeedbacks = feedbacks.length;

      const processedFeedbacks = feedbacks.map(feedback => {
        const car = cars.find(c => c.id === feedback.carId) || {};
        let user = null;
        // If userId looks like an email, match by email
        if (feedback.userId && feedback.userId.includes('@')) {
          user = users.find(u => u.email === feedback.userId);
        } else if (feedback.userId) {
          user = users.find(u => u.id === feedback.userId);
        }
        return {
          ...feedback,
          carId: feedback.carId || 'N/A',
          carName: car.name || 'Unknown Car',
          carBrand: car.brand || 'Unknown Brand',
          userEmail: user?.email || feedback.email || feedback.userId || 'Unknown Email',
          userName: user?.name || feedback.email || feedback.userId || 'Unknown User',
          feedbackText: feedback.feedback || 'No feedback text',
          sentiment: feedback.sentiment || 'neutral',
          date: feedback.createdAt || feedback.date || 'N/A'
        };
      });
      setFeedbackData(processedFeedbacks);
      setFilteredFeedbacks(processedFeedbacks); // default: all

      const recentFeedbacks = processedFeedbacks
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5);

      // Updated pie chart data without numbers in parentheses
      const pieData = [
        {
          name: "Bookings",
          count: totalBookings,
          color: "#FF6384",
          legendFontColor: "#7F7F7F",
          legendFontSize: 12
        },
        {
          name: "Payments",
          count: processedReturnCars.length + processedBookings.length,
          color: "#36A2EB",
          legendFontColor: "#7F7F7F",
          legendFontSize: 12
        },
        {
          name: "Feedbacks",
          count: totalFeedbacks,
          color: "#FFCE56",
          legendFontColor: "#7F7F7F",
          legendFontSize: 12
        },
        {
          name: "Return Cars",
          count: returnCarsData.length,
          color: "#4BC0C0",
          legendFontColor: "#7F7F7F",
          legendFontSize: 12
        },
        {
          name: "Users",
          count: totalUsers,
          color: "#9966FF",
          legendFontColor: "#7F7F7F",
          legendFontSize: 12
        }
      ];

      setPieChartData(pieData);

      setDashboardData({
        totalBookings,
        totalRevenue: totalIncome,
        totalCars,
        totalUsers,
        totalDrivers,
        profitLoss,
        returnCarsIncome,
        bookingsIncome,
        recentBookings: processedBookings.slice(0, 5),
        recentFeedbacks,
        payments: processedReturnCars.concat(processedBookings).slice(0, 5),
        bookingGrowth: 15.5,
        revenueGrowth: 20.3,
        totalFeedbacks,
      });
    } catch (error) {
      console.error("Error fetching data:", error);
      setError("Failed to load dashboard data. Please try again.");
      
      const fallbackReturnCars = [{
        bookingId: "OTTGk5YIIDurPwFJf5m",
        carId: "OQhd4luv52Ka6qE4nsW",
        carName: "Civic Civic Sedan Hybrid",
        email: "abdulmanan211400102@gmail.com",
        endDate: "30 Jun 2025",
        notified: true,
        paidAmount: 20200,
        remainingAmount: 80800,
        returnDate: "2025-06-26T20:49:49.051Z",
        userName: "Abdul Manan",
        startDate: "2025-06-20"
      }];
      
      const fallbackBookings = [{
        id: "1",
        carId: "OQhd4luv52Ka6qE4nsW",
        carName: "Toyota Camry",
        email: "user1@example.com",
        userName: "John Doe",
        paidAmount: 15000,
        bookingDate: "2023-06-15",
        startDate: "2023-06-20",
        status: "Ongoing"
      }];
      
      setReturnCars(fallbackReturnCars);
      setBookings(fallbackBookings);
      
      const { totalIncome, profitLoss, returnCarsIncome, bookingsIncome } = calculateFinancials(fallbackReturnCars, fallbackBookings);
      
      const fallbackFeedbacks = [
        {
          id: "1",
          carId: "OQhd4luv52Ka6qE4nsW",
          carName: "Civic Civic Sedan Hybrid",
          userEmail: "user1@example.com",
          userName: "John Doe",
          feedbackText: "Great car, very comfortable for long drives.",
          sentiment: "positive",
          rating: 5,
          date: "2023-06-15"
        }
      ];
      
      setFeedbackData(fallbackFeedbacks);
      
      // Updated fallback pie chart data without numbers in parentheses
      const fallbackPieData = [
        {
          name: "Bookings",
          count: 3,
          color: "#FF6384",
          legendFontColor: "#7F7F7F",
          legendFontSize: 12
        },
        {
          name: "Payments",
          count: 2,
          color: "#36A2EB",
          legendFontColor: "#7F7F7F",
          legendFontSize: 12
        },
        {
          name: "Feedbacks",
          count: 1,
          color: "#FFCE56",
          legendFontColor: "#7F7F7F",
          legendFontSize: 12
        },
        {
          name: "Return Cars",
          count: 1,
          color: "#4BC0C0",
          legendFontColor: "#7F7F7F",
          legendFontSize: 12
        },
        {
          name: "Users",
          count: 6,
          color: "#9966FF",
          legendFontColor: "#7F7F7F",
          legendFontSize: 12
        }
      ];
      
      setPieChartData(fallbackPieData);
      
      setDashboardData({
        totalBookings: 3,
        totalRevenue: totalIncome,
        totalCars: 78,
        totalUsers: 6,
        totalDrivers: 32,
        profitLoss,
        returnCarsIncome,
        bookingsIncome,
        recentBookings: fallbackBookings,
        recentFeedbacks: fallbackFeedbacks,
        payments: fallbackReturnCars.concat(fallbackBookings).slice(0, 5),
        bookingGrowth: 15.5,
        revenueGrowth: 20.3,
        totalFeedbacks: 1,
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedBrand) {
      setFilteredFeedbacks(feedbackData.filter(fb => fb.carBrand === selectedBrand));
    } else {
      setFilteredFeedbacks(feedbackData);
    }
  }, [selectedBrand, feedbackData]);

  const onRefresh = () => {
    fetchData();
  };

  const handleCardPress = (card) => {
    setSelectedCard(card);
    setModalVisible(true);
  };

  const handlePaymentPress = (payment) => {
    setSelectedPayment(payment);
    setPaymentModalVisible(true);
  };

  const handleFeedbackPress = (feedback) => {
    setSelectedFeedback(feedback);
    setFeedbackModalVisible(true);
  };

  const renderStatCard = (icon, label, value, growth, color) => (
    <TouchableOpacity
      style={[styles.statCard, { backgroundColor: color }]}
      onPress={() => handleCardPress({ label, value, growth })}
    >
      <View style={styles.statIconContainer}>
        <Ionicons name={icon} size={24} color="#fff" />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      {growth && (
        <View style={styles.growthContainer}>
          <Ionicons
            name={growth > 0 ? "trending-up" : "trending-down"}
            size={16}
            color="#fff"
          />
          <Text style={styles.growthText}>{Math.abs(growth)}%</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const renderModal = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={modalVisible}
      onRequestClose={() => setModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{selectedCard?.label}</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={24} color="#6c757d" />
            </TouchableOpacity>
          </View>
          
          <View style={styles.modalValueContainer}>
            <Text style={styles.modalValue}>
              {typeof selectedCard?.value === "number"
                ? selectedCard?.value.toLocaleString()
                : selectedCard?.value}
            </Text>
            {selectedCard?.growth && (
              <View style={[
                styles.modalGrowthContainer,
                { backgroundColor: selectedCard.growth > 0 ? "#28a74520" : "#dc354520" }
              ]}>
                <Ionicons
                  name={selectedCard.growth > 0 ? "trending-up" : "trending-down"}
                  size={16}
                  color={selectedCard.growth > 0 ? "#28a745" : "#dc3545"}
                />
                <Text style={[
                  styles.modalGrowthText,
                  { color: selectedCard.growth > 0 ? "#28a745" : "#dc3545" }
                ]}>
                  {Math.abs(selectedCard.growth)}%
                </Text>
              </View>
            )}
          </View>
          
          <Text style={styles.modalDescription}>
            {selectedCard?.label} for the current period. This includes all 
            {selectedCard?.label.toLowerCase().includes("booking") ? " reservations" : ""}
            {selectedCard?.label.toLowerCase().includes("revenue") ? " income generated" : ""}
            {selectedCard?.label.toLowerCase().includes("car") ? " vehicles in our fleet" : ""}
            {selectedCard?.label.toLowerCase().includes("user") ? " registered customers" : ""}.
          </Text>
          
          <View style={styles.modalFooter}>
            <Text style={styles.modalUpdatedText}>Updated just now</Text>
          </View>
        </View>
      </View>
    </Modal>
  );

  const renderPaymentModal = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={paymentModalVisible}
      onRequestClose={() => setPaymentModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {selectedPayment?.type === 'return' ? 'Completed Rental' : 'Booking'} Details
            </Text>
            <TouchableOpacity onPress={() => setPaymentModalVisible(false)}>
              <Ionicons name="close" size={24} color="#6c757d" />
            </TouchableOpacity>
          </View>
          
          {selectedPayment && (
            <View style={styles.paymentDetailsContainer}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>User:</Text>
                <Text style={styles.detailValue}>{selectedPayment.userName || selectedPayment.email}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Email:</Text>
                <Text style={styles.detailValue}>{selectedPayment.email}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Car:</Text>
                <Text style={styles.detailValue}>{selectedPayment.carName} (ID: {selectedPayment.carId})</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Booking ID:</Text>
                <Text style={styles.detailValue}>{selectedPayment.bookingId || selectedPayment.id}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Start Date:</Text>
                <Text style={styles.detailValue}>
                  {selectedPayment.startDate || 'N/A'}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>
                  {selectedPayment.type === 'return' ? 'Return Date:' : 'Booking Date:'}
                </Text>
                <Text style={styles.detailValue}>
                  {selectedPayment.type === 'return' 
                    ? selectedPayment.returnDate 
                    : selectedPayment.bookingDate || 'N/A'}
                </Text>
              </View>
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Paid Amount:</Text>
                <Text style={[styles.detailValue, styles.amountValue]}>Rs. {selectedPayment.paidAmount.toLocaleString()}</Text>
              </View>
              
              {selectedPayment.type === 'return' && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Remaining Amount:</Text>
                  <Text style={[styles.detailValue, styles.amountValue]}>Rs. {selectedPayment.remainingAmount.toLocaleString()}</Text>
                </View>
              )}
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Total Amount:</Text>
                <Text style={[styles.detailValue, styles.totalAmount]}>
                  Rs. {(selectedPayment.paidAmount + (selectedPayment.remainingAmount || 0)).toLocaleString()}
                </Text>
              </View>
              
              {selectedPayment.type === 'booking' && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Status:</Text>
                  <Text style={[
                    styles.detailValue,
                    { 
                      color: selectedPayment.status === 'Completed' ? '#28a745' : 
                            selectedPayment.status === 'Ongoing' ? '#17a2b8' : '#6c757d'
                    }
                  ]}>
                    {selectedPayment.status}
                  </Text>
                </View>
              )}
            </View>
          )}
          
          <View style={styles.modalFooter}>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => setPaymentModalVisible(false)}
            >
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  const renderFeedbackModal = () => (
    <Modal
      animationType="fade"
      transparent={true}
      visible={feedbackModalVisible}
      onRequestClose={() => setFeedbackModalVisible(false)}
    >
      <View style={{flex:1, justifyContent:'center', alignItems:'center', backgroundColor:'rgba(0,0,0,0.25)'}}>
        <View style={{
          width:'94%',
          maxWidth:480,
          backgroundColor:'#fff',
          borderRadius:22,
          overflow:'hidden',
          shadowColor:'#000',
          shadowOffset:{width:0,height:8},
          shadowOpacity:0.18,
          shadowRadius:24,
          elevation:8,
          padding:0,
          alignSelf:'center',
          minHeight:200
        }}>
          {/* Header */}
          <View style={{
            backgroundColor:'linear-gradient(90deg, #4e73df 60%, #3751be 100%)',
            background:'#4e73df',
            padding:22,
            borderTopLeftRadius:22,
            borderTopRightRadius:22,
            shadowColor:'#000',
            shadowOffset:{width:0,height:2},
            shadowOpacity:0.10,
            shadowRadius:8,
            elevation:2
          }}>
            <View style={{flexDirection:'row', justifyContent:'space-between', alignItems:'center'}}>
              <Text style={{fontSize:20, fontWeight:'bold', color:'#fff', letterSpacing:0.5}}>Feedbacks for {selectedFeedback?.carName}</Text>
              <TouchableOpacity
                onPress={() => setFeedbackModalVisible(false)}
                style={{backgroundColor:'#fff', borderRadius:20, padding:6, shadowColor:'#000', shadowOffset:{width:0,height:1}, shadowOpacity:0.10, shadowRadius:4, elevation:2}}
              >
                <Ionicons name="close" size={28} color="#4e73df" />
              </TouchableOpacity>
            </View>
          </View>
          {/* Divider */}
          <View style={{height:1, backgroundColor:'#e3e6f0', width:'100%'}} />
          {/* Feedbacks */}
          {selectedFeedback && (
            <ScrollView style={{maxHeight:380, padding:22, backgroundColor:'#f8f9fc'}} showsVerticalScrollIndicator={false}>
              {feedbackData.filter(fb => fb.carId === selectedFeedback.carId).map((fb, idx) => {
                return (
                  <TouchableOpacity
                    key={idx}
                    activeOpacity={0.95}
                    style={{
                      marginBottom:22,
                      backgroundColor:'#fff',
                      borderRadius:14,
                      padding:18,
                      shadowColor:'#000',
                      shadowOffset:{width:0,height:4},
                      shadowOpacity:0.10,
                      shadowRadius:10,
                      elevation:3,
                      borderWidth:1,
                      borderColor:'#e3e6f0',
                      transform:[{scale:1}],
                      transition:'transform 0.15s',
                    }}
                  >
                    <View style={{flexDirection:'row', alignItems:'center', marginBottom:8}}>
                      <Text style={{fontWeight:'bold', color:'#4e73df', fontSize:16}}>{fb.carName}</Text>
                      {/* Only show email if it's not the same as the name */}
                      {fb.userEmail && fb.userEmail !== fb.userName && (
                        <Text style={{fontSize:13, color:'#adb5bd', marginLeft:10}}>{fb.userEmail}</Text>
                      )}
                    </View>
                    {/* Car ID below car name */}
                    <Text style={{fontSize:12, color:'#adb5bd', marginBottom:6}}>Car ID: {fb.carId}</Text>
                    <View style={{flexDirection:'row', alignItems:'center', marginBottom:8}}>
                      <Text style={{fontWeight:'bold', color:'#4e73df', fontSize:16}}>{fb.userName}</Text>
                    </View>
                    <Text style={{fontSize:15, color:'#2c3e50', marginBottom:8, lineHeight:21}}>{fb.feedbackText}</Text>
                    <View style={{flexDirection:'row', alignItems:'center', marginBottom:5}}>
                      <Text style={{fontSize:13, color:'#6c757d', marginRight:8}}>Sentiment:</Text>
                      <Text style={{fontSize:13, color:fb.sentiment==='positive'?'#28a745':fb.sentiment==='negative'?'#dc3545':'#ffc107', fontWeight:'bold'}}>{fb.sentiment}</Text>
                    </View>
                    <Text style={{fontSize:12, color:'#adb5bd', marginTop:2}}>Date: {fb.date}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
          {/* Footer */}
          <View style={{backgroundColor:'#f8f9fc', borderBottomLeftRadius:22, borderBottomRightRadius:22, padding:18, alignItems:'center'}}>
            <TouchableOpacity 
              style={{backgroundColor:'#4e73df', borderRadius:10, paddingVertical:12, paddingHorizontal:36, shadowColor:'#000', shadowOffset:{width:0,height:2}, shadowOpacity:0.10, shadowRadius:6, elevation:2}}
              onPress={() => setFeedbackModalVisible(false)}
            >
              <Text style={{color:'#fff', fontWeight:'bold', fontSize:16, letterSpacing:0.5}}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  const renderTabContent = () => {
    if (error && !dashboardData) {
      return (
        <View style={styles.errorContainer}>
          <Ionicons name="warning" size={48} color="#dc3545" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchData}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (!dashboardData) return null;

    switch (activeTab) {
      case "overview":
        return (
          <>
            <View style={styles.statsRow}>
              {renderStatCard("calendar", "Bookings", dashboardData.totalBookings, dashboardData.bookingGrowth, "#4e73df")}
              {renderStatCard("cash", "Revenue", `Rs. ${dashboardData.totalRevenue.toLocaleString()}`, dashboardData.revenueGrowth, "#1cc88a")}
            </View>
            <View style={styles.statsRow}>
              {renderStatCard("car", "Cars", dashboardData.totalCars, null, "#36b9cc")}
              {renderStatCard("people", "Users", dashboardData.totalUsers, null, "#f6c23e")}
            </View>
            
            <View style={styles.chartContainer}>
              <Text style={styles.chartTitle}>Statistics Overview</Text>
              <PieChart
                data={pieChartData}
                width={screenWidth - 40}
                height={200}
                chartConfig={{
                  color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                }}
                accessor="count"
                backgroundColor="transparent"
                paddingLeft="15"
                absolute
                style={styles.chart}
              />
            </View>
          </>
        );
        
      case "feedback":
        return (
          <View style={styles.feedbackContainer}>
            <Text style={styles.sectionTitle}>Customer Feedback</Text>
            <View style={{marginBottom: 18, paddingHorizontal: 4}}>
              <Text style={{fontWeight:'bold', marginBottom: 8, fontSize:16, color:'#2c3e50'}}>Filter by Brand:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{paddingVertical: 4}}>
                <TouchableOpacity
                  style={[{
                    paddingVertical:8, paddingHorizontal:18, borderRadius:20, marginRight:10,
                    backgroundColor:!selectedBrand?'#4e73df':'#f1f3fa',
                    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 4, elevation: 2,
                    borderWidth: 1, borderColor:!selectedBrand?'#4e73df':'#e3e6f0',
                  }]}
                  onPress={()=>setSelectedBrand(null)}
                >
                  <Text style={{color:!selectedBrand?'#fff':'#4e73df', fontWeight:'bold'}}>All</Text>
                </TouchableOpacity>
                {[...new Set(feedbackData.map(fb=>fb.carBrand))].map((brand, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={[{
                      paddingVertical:8, paddingHorizontal:18, borderRadius:20, marginRight:10,
                      backgroundColor:selectedBrand===brand?'#4e73df':'#f1f3fa',
                      shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 4, elevation: 2,
                      borderWidth: 1, borderColor:selectedBrand===brand?'#4e73df':'#e3e6f0',
                    }]}
                    onPress={()=>setSelectedBrand(brand)}
                  >
                    <Text style={{color:selectedBrand===brand?'#fff':'#4e73df', fontWeight:'bold'}}>{brand}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            {filteredFeedbacks.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="chatbubble-outline" size={48} color="#adb5bd" />
                <Text style={styles.emptyStateText}>No feedback available for this brand</Text>
              </View>
            ) : (
              <>
                {filteredFeedbacks.map((item, index) => {
                  return (
                    <TouchableOpacity 
                      key={index} 
                      style={styles.feedbackCard}
                      onPress={() => handleFeedbackPress(item)}
                    >
                      <View style={styles.feedbackHeader}>
                        <Text style={styles.feedbackCarName}>{item.carName}</Text>
                      </View>
                      <Text style={styles.feedbackTextPreview} numberOfLines={1}>
                        {item.feedbackText}
                      </Text>
                      <View style={styles.feedbackFooter}>
                        <Text style={styles.feedbackDate}>{item.date}</Text>
                        <View style={[
                          styles.sentimentBadge,
                          { 
                            backgroundColor: item.sentiment === 'positive' ? '#28a74520' : 
                                            item.sentiment === 'negative' ? '#dc354520' : '#ffc10720',
                            borderColor: item.sentiment === 'positive' ? '#28a745' : 
                                        item.sentiment === 'negative' ? '#dc3545' : '#ffc107'
                          }
                        ]}>
                          <Text style={[
                            styles.sentimentText,
                            { 
                              color: item.sentiment === 'positive' ? '#28a745' : 
                                    item.sentiment === 'negative' ? '#dc3545' : '#ffc107'
                            }
                          ]}>
                            {item.sentiment.charAt(0).toUpperCase() + item.sentiment.slice(1)}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
                <TouchableOpacity style={styles.viewAllButton}>
                  <Text style={styles.viewAllButtonText}>View All Feedback</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        );
        
      case "financials":
        return (
          <View style={styles.financialContainer}>
            <View style={styles.statsRow}>
              {renderStatCard("wallet", "Total Income", `Rs. ${dashboardData.totalRevenue.toLocaleString()}`, null, "#1cc88a")}
              {renderStatCard("alert-circle", "Expenses", `Rs. ${TOTAL_EXPENSES.toLocaleString()}`, null, "#e74a3b")}
            </View>
            
            <View style={styles.incomeBreakdown}>
              <View style={styles.incomeRow}>
                <Text style={styles.incomeLabel}>From Completed Rentals:</Text>
                <Text style={styles.incomeValue}>Rs. {dashboardData.returnCarsIncome.toLocaleString()}</Text>
              </View>
              <View style={styles.incomeRow}>
                <Text style={styles.incomeLabel}>From Ongoing Bookings:</Text>
                <Text style={styles.incomeValue}>Rs. {dashboardData.bookingsIncome.toLocaleString()}</Text>
              </View>
            </View>
            
            <View style={styles.profitCard}>
              <Text style={styles.profitLabel}>Profit/Loss</Text>
              <Text style={[
                styles.profitValue,
                { color: dashboardData.profitLoss >= 0 ? "#28a745" : "#dc3545" }
              ]}>
                {dashboardData.profitLoss >= 0 ? "+" : "-"}Rs. {Math.abs(dashboardData.profitLoss).toLocaleString()}
              </Text>
              <Text style={styles.profitDescription}>
                {dashboardData.profitLoss >= 0 ? "Profit" : "Loss"} for current period
              </Text>
            </View>
            
            <Text style={styles.sectionTitle}>Completed Rentals</Text>
            {returnCars.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="car-outline" size={48} color="#adb5bd" />
                <Text style={styles.emptyStateText}>No completed rentals found</Text>
              </View>
            ) : (
              <>
                <View style={styles.paymentHeader}>
                  <Text style={[styles.paymentHeaderText, { flex: 2 }]}>Car Details</Text>
                  <Text style={[styles.paymentHeaderText, { flex: 1, textAlign: 'right' }]}>Paid Amount</Text>
                  <Text style={[styles.paymentHeaderText, { flex: 1, textAlign: 'right' }]}>Remaining</Text>
                </View>
                
                {returnCars.map((payment, index) => (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.paymentRow}
                    onPress={() => handlePaymentPress({
                      ...payment,
                      type: 'return'
                    })}
                  >
                    <View style={styles.paymentCarInfo}>
                      <Text style={styles.paymentCarName}>{payment.carName}</Text>
                      <Text style={styles.paymentCarUser}>{payment.userName || payment.email}</Text>
                    </View>
                    <Text style={[styles.paymentAmount, { textAlign: 'right' }]}>
                      Rs. {payment.paidAmount.toLocaleString()}
                    </Text>
                    <Text style={[styles.paymentRemaining, { 
                      textAlign: 'right',
                      color: payment.remainingAmount > 0 ? '#dc3545' : '#28a745'
                    }]}>
                      Rs. {payment.remainingAmount.toLocaleString()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </>
            )}
            
            <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Ongoing Bookings</Text>
            {bookings.filter(b => !returnCars.some(rc => rc.bookingId === b.id)).length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="calendar-outline" size={48} color="#adb5bd" />
                <Text style={styles.emptyStateText}>No ongoing bookings found</Text>
              </View>
            ) : (
              <>
                <View style={styles.paymentHeader}>
                  <Text style={[styles.paymentHeaderText, { flex: 2 }]}>Booking Details</Text>
                  <Text style={[styles.paymentHeaderText, { flex: 1, textAlign: 'right' }]}>Paid Amount</Text>
                  <Text style={[styles.paymentHeaderText, { flex: 1, textAlign: 'right' }]}>Status</Text>
                </View>
                
                {bookings
                  .filter(b => !returnCars.some(rc => rc.bookingId === b.id))
                  .map((booking, index) => (
                    <TouchableOpacity 
                      key={index} 
                      style={styles.paymentRow}
                      onPress={() => handlePaymentPress({
                        ...booking,
                        type: 'booking'
                      })}
                    >
                      <View style={styles.paymentCarInfo}>
                        <Text style={styles.paymentCarName}>{booking.carName}</Text>
                        <Text style={styles.paymentCarUser}>{booking.userName || booking.email}</Text>
                      </View>
                      <Text style={[styles.paymentAmount, { textAlign: 'right' }]}>
                        Rs. {booking.paidAmount.toLocaleString()}
                      </Text>
                      <Text style={[
                        styles.paymentStatus,
                        { 
                          textAlign: 'right',
                          color: booking.status === 'Completed' ? '#28a745' : 
                                booking.status === 'Ongoing' ? '#17a2b8' : '#6c757d'
                        }
                      ]}>
                        {booking.status}
                      </Text>
                    </TouchableOpacity>
                  ))}
              </>
            )}
          </View>
        );
        
      default:
        return null;
    }
  };

  if (loading && !dashboardData) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4e73df" />
        <Text style={styles.loadingText}>Loading Dashboard Data...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={true}
        >
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Car Rental Dashboard</Text>
            <View style={styles.headerActions}>
              <TouchableOpacity style={styles.notificationButton}>
                <Ionicons name="notifications" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
          
          <View style={styles.tabsContainer}>
            <TouchableOpacity
              style={[styles.tab, activeTab === "overview" && styles.activeTab]}
              onPress={() => setActiveTab("overview")}
            >
              <Ionicons 
                name="speedometer" 
                size={20} 
                color={activeTab === "overview" ? "#4e73df" : "#6c757d"} 
              />
              <Text style={[styles.tabText, activeTab === "overview" && styles.activeTabText]}>
                Overview
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.tab, activeTab === "feedback" && styles.activeTab]}
              onPress={() => setActiveTab("feedback")}
            >
              <Ionicons 
                name="star" 
                size={20} 
                color={activeTab === "feedback" ? "#4e73df" : "#6c757d"} 
              />
              <Text style={[styles.tabText, activeTab === "feedback" && styles.activeTabText]}>
                Feedback
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.tab, activeTab === "financials" && styles.activeTab]}
              onPress={() => setActiveTab("financials")}
            >
              <Ionicons 
                name="cash" 
                size={20} 
                color={activeTab === "financials" ? "#4e73df" : "#6c757d"} 
              />
              <Text style={[styles.tabText, activeTab === "financials" && styles.activeTabText]}>
                Financials
              </Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView 
            style={styles.contentContainer}
            contentContainerStyle={styles.contentContainerStyle}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={["#4e73df"]}
                tintColor="#4e73df"
              />
            }
          >
            {renderTabContent()}
          </ScrollView>
          
          {renderModal()}
          {renderPaymentModal()}
          {renderFeedbackModal()}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fc',
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fc',
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: '#4e73df',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#f8f9fc',
  },
  errorText: {
    marginTop: 16,
    fontSize: 16,
    color: '#dc3545',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#4e73df',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 6,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: '500',
  },
  header: {
    backgroundColor: '#4e73df',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerActions: {
    flexDirection: 'row',
  },
  notificationButton: {
    marginLeft: 15,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e3e6f0',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#4e73df',
  },
  tabText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#6c757d',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#4e73df',
  },
  contentContainer: {
    flex: 1,
  },
  contentContainerStyle: {
    padding: 20,
    paddingBottom: 40,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    width: '48%',
    borderRadius: 10,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 10,
  },
  growthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  growthText: {
    fontSize: 12,
    color: '#fff',
    marginLeft: 5,
  },
  chartContainer: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 15,
  },
  chart: {
    borderRadius: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 15,
  },
  viewAllButton: {
    marginTop: 15,
    paddingVertical: 10,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#e3e6f0',
  },
  viewAllButtonText: {
    color: '#4e73df',
    fontWeight: '500',
  },
  feedbackContainer: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  feedbackCard: {
    backgroundColor: '#f8f9fc',
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
  },
  feedbackHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  feedbackCarId: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  feedbackCarName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  feedbackTextPreview: {
    fontSize: 14,
    color: '#6c757d',
    marginBottom: 8,
  },
  feedbackFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  feedbackDate: {
    fontSize: 12,
    color: '#adb5bd',
  },
  sentimentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  sentimentText: {
    fontSize: 12,
    fontWeight: '500',
  },
  feedbackDetailsContainer: {
    marginBottom: 20,
  },
  feedbackSection: {
    marginVertical: 15,
    paddingVertical: 15,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e3e6f0',
  },
  sentimentSection: {
    marginBottom: 15,
  },
  ratingSection: {
    marginBottom: 15,
  },
  sectionSubtitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
  },
  feedbackText: {
    fontSize: 14,
    color: '#6c757d',
    lineHeight: 20,
  },
  financialContainer: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  incomeBreakdown: {
    backgroundColor: '#f8f9fc',
    borderRadius: 8,
    padding: 15,
    marginBottom: 20,
  },
  incomeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  incomeLabel: {
    fontSize: 14,
    color: '#6c757d',
  },
  incomeValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2c3e50',
  },
  profitCard: {
    backgroundColor: '#f8f9fc',
    borderRadius: 8,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  profitLabel: {
    fontSize: 14,
    color: '#6c757d',
    marginBottom: 5,
  },
  profitValue: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  profitDescription: {
    fontSize: 12,
    color: '#adb5bd',
  },
  paymentHeader: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e3e6f0',
    marginBottom: 10,
  },
  paymentHeaderText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#6c757d',
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f8f9fc',
  },
  paymentCarInfo: {
    flex: 2,
  },
  paymentCarName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2c3e50',
  },
  paymentCarUser: {
    fontSize: 12,
    color: '#adb5bd',
  },
  paymentAmount: {
    flex: 1,
    fontSize: 14,
    color: '#28a745',
    fontWeight: '500',
  },
  paymentRemaining: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  paymentStatus: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 10,
    width: '90%',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  modalValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginRight: 15,
  },
  modalGrowthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  modalGrowthText: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 5,
  },
  modalDescription: {
    fontSize: 14,
    color: '#6c757d',
    lineHeight: 22,
    marginBottom: 20,
  },
  modalFooter: {
    borderTopWidth: 1,
    borderTopColor: '#e3e6f0',
    paddingTop: 15,
  },
  modalUpdatedText: {
    fontSize: 12,
    color: '#adb5bd',
    textAlign: 'right',
  },
  emptyState: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyStateText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6c757d',
  },
  paymentDetailsContainer: {
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 14,
    color: '#6c757d',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 14,
    color: '#2c3e50',
  },
  amountValue: {
    fontWeight: '500',
  },
  totalAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4e73df',
  },
  closeButton: {
    backgroundColor: '#4e73df',
    padding: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontWeight: '500',
  },
  ratingContainer: {
    flexDirection: 'row',
  },
});

export default CarRentalDashboard;