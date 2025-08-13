import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Image,
  Alert,
  ActivityIndicator,
  StatusBar,
  ImageBackground,
  Platform,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';

const USERS_BASE_URL = 'https://car-rental-60102-default-rtdb.firebaseio.com/users';
const CHATS_BASE_URL = 'https://car-rental-60102-default-rtdb.firebaseio.com/chats';

const themes = {
  whatsapp: {
    primary: '#075e54',
    secondary: '#128c7e',
    bubbleOut: '#dcf8c6',
    bubbleIn: '#ffffff',
    textOut: '#000000',
    textIn: '#000000',
    background: '#e5ddd5',
    statusBar: '#075e54',
  },
  instagram: {
    primary: '#405de6',
    secondary: '#5851db',
    bubbleOut: '#ffffff',
    bubbleIn: '#efefef',
    textOut: '#000000',
    textIn: '#000000',
    background: '#fafafa',
    statusBar: '#405de6',
  },
  dark: {
    primary: '#1e1e1e',
    secondary: '#2d2d2d',
    bubbleOut: '#2d5278',
    bubbleIn: '#3e3e3e',
    textOut: '#ffffff',
    textIn: '#ffffff',
    background: '#121212',
    statusBar: '#1e1e1e',
  },
  purple: {
    primary: '#6a11cb',
    secondary: '#2575fc',
    bubbleOut: '#d6c3f8',
    bubbleIn: '#ffffff',
    textOut: '#000000',
    textIn: '#000000',
    background: '#f3e9ff',
    statusBar: '#6a11cb',
  },
};

const ChatScreen = () => {
  const [selectedUser, setSelectedUser] = useState(null);
  const [input, setInput] = useState('');
  const [searchText, setSearchText] = useState('');
  const [users, setUsers] = useState([]);
  const [currentTheme, setCurrentTheme] = useState('instagram');
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [loading, setLoading] = useState(true);
  const [fullMessages, setFullMessages] = useState({});
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [showMessageMenu, setShowMessageMenu] = useState(false);
  const scrollViewRef = useRef();

  useEffect(() => {
    const fetchUsersWithLastMessage = async () => {
      try {
        setLoading(true);
        
        // First fetch all chats
        const chatsRes = await axios.get(`${CHATS_BASE_URL}.json`);
        const chatsData = chatsRes.data || {};
        
        // Process users who have at least one message
        const usersWithLastMessage = await Promise.all(
          Object.keys(chatsData).map(async userId => {
            const userRes = await axios.get(`${USERS_BASE_URL}/${userId}.json`);
            const user = userRes.data || {};
            
            // Get all messages and find the last one
            const messages = chatsData[userId].messages || {};
            const messageEntries = Object.entries(messages);
            
            if (messageEntries.length === 0) return null;
            
            // Find the most recent message
            const lastMessage = messageEntries.reduce((latest, [key, value]) => {
              const currentTime = new Date(value.time).getTime();
              const latestTime = latest ? new Date(latest.time).getTime() : 0;
              return currentTime > latestTime ? { id: key, ...value } : latest;
            }, null);

            return {
              id: userId,
              name: user?.fullName || 'Unknown',
              image: user?.profileImage || user?.image || null,
              lastSeen: user?.lastSeen || 'offline',
              lastMessage: lastMessage // Store the last message
            };
          })
        );

        // Filter out null values (users with no messages)
        setUsers(usersWithLastMessage.filter(user => user !== null));
      } catch (error) {
        console.error('Error fetching data:', error);
        Alert.alert('Error', 'Failed to load chat data');
      } finally {
        setLoading(false);
      }
    };

    fetchUsersWithLastMessage();
  }, []);

  const fetchFullMessages = async (userId) => {
    try {
      if (fullMessages[userId]) return; // Already loaded
      
      const chatRes = await axios.get(`${CHATS_BASE_URL}/${userId}.json`);
      const chatData = chatRes.data || {};
      
      if (chatData.messages) {
        const messages = Object.entries(chatData.messages)
          .map(([key, value]) => ({
            id: key,
            ...value,
            timestamp: new Date(value.time)
          }))
          .sort((a, b) => a.timestamp - b.timestamp); // Sort chronologically
        
        setFullMessages(prev => ({
          ...prev,
          [userId]: messages
        }));
      }
    } catch (error) {
      console.error('Error fetching full messages:', error);
    }
  };

  const getImageSource = (imageUrl) => {
    if (!imageUrl) {
      // Return a placeholder if no image URL
      return { uri: 'https://via.placeholder.com/150?text=No+Image' };
    }
    return { uri: imageUrl };
  };

  const handleSend = async () => {
    if (input.trim() && selectedUser) {
      const newMessage = {
        text: input,
        sender: 'admin',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        seen: false,
        timestamp: new Date()
      };

      try {
        // Update in Firebase
        const chatRes = await axios.get(`${CHATS_BASE_URL}/${selectedUser.id}.json`);
        const currentChat = chatRes.data || { messages: {} };
        
        const newKey = `msg_${Date.now()}`;
        await axios.patch(`${CHATS_BASE_URL}/${selectedUser.id}.json`, {
          messages: {
            ...currentChat.messages,
            [newKey]: newMessage
          }
        });

        // Update local state
        const updatedUsers = users.map(user => {
          if (user.id === selectedUser.id) {
            return {
              ...user,
              lastMessage: {
                id: newKey,
                ...newMessage
              }
            };
          }
          return user;
        });

        setUsers(updatedUsers);
        
        // Update full messages if they're loaded
        if (fullMessages[selectedUser.id]) {
          setFullMessages(prev => ({
            ...prev,
            [selectedUser.id]: [
              ...prev[selectedUser.id],
              {
                id: newKey,
                ...newMessage
              }
            ]
          }));
        }

        setSelectedUser(prev => ({
          ...prev,
          lastMessage: {
            id: newKey,
            ...newMessage
          }
        }));
        
        setInput('');
        
        setTimeout(() => {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }, 100);
      } catch (error) {
        console.error('Error sending message:', error);
        Alert.alert('Error', 'Failed to send message');
      }
    }
  };

  const deleteMessage = async () => {
    if (!selectedMessage || !selectedUser) return;
    
    try {
      // Get current chat data
      const chatRes = await axios.get(`${CHATS_BASE_URL}/${selectedUser.id}.json`);
      const currentChat = chatRes.data || { messages: {} };
      
      // Remove the message from Firebase
      const updatedMessages = { ...currentChat.messages };
      delete updatedMessages[selectedMessage.id];
      
      await axios.patch(`${CHATS_BASE_URL}/${selectedUser.id}.json`, {
        messages: updatedMessages
      });
      
      // Update local state
      const updatedFullMessages = fullMessages[selectedUser.id].filter(
        msg => msg.id !== selectedMessage.id
      );
      
      setFullMessages(prev => ({
        ...prev,
        [selectedUser.id]: updatedFullMessages
      }));
      
      // Update last message in users list if needed
      if (selectedMessage.id === selectedUser.lastMessage?.id) {
        const newLastMessage = updatedFullMessages.length > 0 
          ? updatedFullMessages[updatedFullMessages.length - 1] 
          : null;
        
        setUsers(prev => 
          prev.map(user => 
            user.id === selectedUser.id 
              ? { ...user, lastMessage: newLastMessage } 
              : user
          )
        );
        
        setSelectedUser(prev => ({
          ...prev,
          lastMessage: newLastMessage
        }));
      }
      
      setShowMessageMenu(false);
      Alert.alert('Success', 'Message deleted successfully');
    } catch (error) {
      console.error('Error deleting message:', error);
      Alert.alert('Error', 'Failed to delete message');
    }
  };

  const renderInbox = () => {
    if (loading) {
      return (
        <View style={[styles.loadingContainer, { backgroundColor: themes[currentTheme].background }]}>
          <ActivityIndicator size="large" color={themes[currentTheme].primary} />
        </View>
      );
    }

    const filteredUsers = users.filter(user =>
      user.name.toLowerCase().includes(searchText.toLowerCase())
    );

    return (
      <View style={[styles.inboxContainer, { backgroundColor: themes[currentTheme].background }]}>
        <StatusBar 
          backgroundColor={themes[currentTheme].statusBar} 
          barStyle={currentTheme === 'dark' ? 'light-content' : 'dark-content'} 
        />
        
        <View style={[styles.header, { backgroundColor: themes[currentTheme].primary }]}>
          <View style={styles.headerLeft}>
            <Ionicons name="chatbubbles" size={28} color="#fff" />
            <Text style={styles.headerTitle}>Messages</Text>
          </View>
          <TouchableOpacity onPress={() => setShowThemePicker(!showThemePicker)}>
            <Ionicons name="moon" size={24} color="#fff" />
          </TouchableOpacity>
        </View>

        {showThemePicker && (
          <View style={[styles.themePicker, { backgroundColor: themes[currentTheme].bubbleIn }]}>
            {Object.keys(themes).map((theme) => (
              <TouchableOpacity
                key={theme}
                style={[
                  styles.themeOption,
                  { backgroundColor: themes[theme].primary },
                  currentTheme === theme && styles.selectedTheme,
                ]}
                onPress={() => {
                  setCurrentTheme(theme);
                  setShowThemePicker(false);
                }}
              />
            ))}
          </View>
        )}

        <View style={[
          styles.searchContainer, 
          { 
            backgroundColor: themes[currentTheme].bubbleIn,
            marginHorizontal: 15,
            marginTop: 10,
          }
        ]}>
          <Ionicons 
            name="search" 
            size={20} 
            color={themes[currentTheme].textIn === '#000000' ? '#888' : '#aaa'} 
            style={styles.searchIcon} 
          />
          <TextInput
            style={[
              styles.searchBar,
              { color: themes[currentTheme].textIn }
            ]}
            placeholder="Search conversations..."
            placeholderTextColor={themes[currentTheme].textIn === '#000000' ? '#888' : '#aaa'}
            value={searchText}
            onChangeText={setSearchText}
          />
        </View>

        <ScrollView 
          contentContainerStyle={styles.inboxList}
          showsVerticalScrollIndicator={false}
        >
          {filteredUsers.length > 0 ? (
            filteredUsers.map((user) => (
              <TouchableOpacity
                key={user.id}
                style={[
                  styles.inboxItem, 
                  { 
                    backgroundColor: themes[currentTheme].background,
                    borderBottomColor: themes[currentTheme].primary + '20',
                  }
                ]}
                onPress={async () => {
                  await fetchFullMessages(user.id);
                  setSelectedUser({
                    ...user,
                    messages: fullMessages[user.id] || [user.lastMessage]
                  });
                }}
              >
                <View style={styles.avatarContainer}>
                  <Image 
                    source={getImageSource(user.image)} 
                    style={[
                      styles.userImage,
                      { borderColor: themes[currentTheme].primary }
                    ]} 
                  />
                  <View style={[
                    styles.statusIndicator,
                    { 
                      backgroundColor: user.lastSeen === 'online' ? '#4CAF50' : '#9E9E9E',
                      borderColor: themes[currentTheme].background
                    }
                  ]} />
                </View>
                <View style={styles.messagePreview}>
                  <Text style={[
                    styles.userName,
                    { color: themes[currentTheme].textIn }
                  ]}>
                    {user.name}
                  </Text>
                  <Text 
                    style={[
                      styles.latestMessage,
                      { 
                        color: themes[currentTheme].textIn === '#000000' ? '#666' : '#aaa',
                      }
                    ]} 
                    numberOfLines={1}
                  >
                    {user.lastMessage?.sender === 'admin' ? 'You: ' : ''}
                    {user.lastMessage?.text || (user.lastMessage?.imageId ? '📷 Photo' : '')}
                  </Text>
                </View>
                <View style={styles.rightSection}>
                  <Text style={[
                    styles.messageTime,
                    { 
                      color: themes[currentTheme].textIn === '#000000' ? '#999' : '#ccc',
                    }
                  ]}>
                    {user.lastMessage?.time}
                  </Text>
                  {user.lastMessage?.sender === 'admin' ? (
                    <Ionicons 
                      name={user.lastMessage?.seen ? "checkmark-done" : "checkmark"} 
                      size={16} 
                      color={user.lastMessage?.seen ? themes[currentTheme].primary : themes[currentTheme].textIn === '#000000' ? '#999' : '#ccc'} 
                    />
                  ) : (
                    user.lastMessage?.seen === false && (
                      <View style={styles.unreadBadge}>
                        <Text style={styles.unreadText}>1</Text>
                      </View>
                    )
                  )}
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.noMessagesContainer}>
              <Text style={[styles.noMessagesText, { color: themes[currentTheme].textIn }]}>
                {users.length === 0 ? 'No conversations yet' : 'No matching conversations found'}
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    );
  };

  const renderChat = () => {
    if (!selectedUser) return null;
    
    const messages = fullMessages[selectedUser.id] || [selectedUser.lastMessage];
    
    return (
      <View style={[styles.chatContainer, { backgroundColor: themes[currentTheme].background }]}>
        <StatusBar 
          backgroundColor={themes[currentTheme].statusBar} 
          barStyle={currentTheme === 'dark' ? 'light-content' : 'dark-content'} 
        />
        
        <View style={[styles.chatHeader, { backgroundColor: themes[currentTheme].primary }]}>
          <TouchableOpacity 
            onPress={() => setSelectedUser(null)} 
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Image
            source={getImageSource(selectedUser.image)}
            style={[
              styles.chatUserImage,
              { borderColor: themes[currentTheme].bubbleOut }
            ]}
          />
          <View style={styles.chatUserInfo}>
            <Text style={styles.chatUserName}>{selectedUser.name}</Text>
            <Text style={styles.chatUserStatus}>
              {selectedUser.lastSeen === 'online' ? 'Online' : 'Offline'}
            </Text>
          </View>
        </View>

        <ScrollView 
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
          onContentSizeChange={() => scrollViewRef.current.scrollToEnd({ animated: true })}
          showsVerticalScrollIndicator={false}
        >
          {messages.map((msg, index) => (
            <View
              key={`${msg.id}_${index}`}
              style={[
                styles.messageBubble,
                msg.sender === 'admin' 
                  ? { 
                      backgroundColor: themes[currentTheme].bubbleOut,
                      borderTopRightRadius: 0,
                      marginLeft: '20%',
                    } 
                  : { 
                      backgroundColor: themes[currentTheme].bubbleIn,
                      borderTopLeftRadius: 0,
                      marginRight: '20%',
                    },
              ]}
            >
              {msg.imageId && (
                <Image 
                  source={{ uri: `https://via.placeholder.com/300x200?text=Image+${msg.imageId}` }}
                  style={styles.messageImage}
                  resizeMode="cover"
                />
              )}
              {msg.text && (
                <Text style={[
                  styles.messageText,
                  msg.sender === 'admin'
                    ? { color: themes[currentTheme].textOut }
                    : { color: themes[currentTheme].textIn }
                ]}>
                  {msg.text}
                </Text>
              )}
              <View style={styles.messageFooter}>
                <Text style={[
                  styles.timeStamp,
                  msg.sender === 'admin'
                    ? { color: themes[currentTheme].textOut + 'aa' }
                    : { color: themes[currentTheme].textIn + 'aa' }
                ]}>
                  {msg.time}
                </Text>
                {msg.sender === 'admin' && (
                  <Ionicons 
                    name={msg.seen ? "checkmark-done" : "checkmark"} 
                    size={16} 
                    color={msg.seen ? themes[currentTheme].primary : themes[currentTheme].textOut + 'aa'} 
                    style={styles.seenIcon}
                  />
                )}
                {msg.sender === 'admin' && (
                  <TouchableOpacity 
                    onPress={() => {
                      setSelectedMessage(msg);
                      setShowMessageMenu(true);
                    }}
                    style={styles.messageMenuButton}
                  >
                    <Ionicons 
                      name="ellipsis-vertical" 
                      size={16} 
                      color={msg.sender === 'admin' 
                        ? themes[currentTheme].textOut + 'aa' 
                        : themes[currentTheme].textIn + 'aa'} 
                    />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </ScrollView>

        <View style={[
          styles.inputContainer, 
          { 
            backgroundColor: themes[currentTheme].background,
            borderTopColor: themes[currentTheme].primary + '20',
          }
        ]}>
          <TouchableOpacity 
            style={styles.themeButton}
            onPress={() => setShowThemePicker(!showThemePicker)}
          >
            <Ionicons 
              name="moon" 
              size={20} 
              color={themes[currentTheme].primary} 
            />
          </TouchableOpacity>
          
          <TextInput
            style={[
              styles.input,
              { 
                backgroundColor: themes[currentTheme].bubbleIn,
                color: themes[currentTheme].textIn,
                borderColor: themes[currentTheme].primary + '40',
              }
            ]}
            value={input}
            onChangeText={setInput}
            placeholder="Type a message..."
            placeholderTextColor={themes[currentTheme].textIn + 'aa'}
            multiline
          />
          
          <TouchableOpacity 
            style={[
              styles.sendButton,
              { 
                backgroundColor: input.trim() ? themes[currentTheme].primary : themes[currentTheme].primary + '40',
              }
            ]} 
            onPress={handleSend}
            disabled={!input.trim()}
          >
            <Ionicons 
              name="send" 
              size={20} 
              color="#fff" 
            />
          </TouchableOpacity>
        </View>

        {showThemePicker && (
          <View style={[
            styles.themePicker, 
            { 
              bottom: Platform.OS === 'ios' ? 80 : 70,
              backgroundColor: themes[currentTheme].bubbleIn,
              borderColor: themes[currentTheme].primary + '20',
            }
          ]}>
            {Object.keys(themes).map((theme) => (
              <TouchableOpacity
                key={theme}
                style={[
                  styles.themeOption,
                  { backgroundColor: themes[theme].primary },
                  currentTheme === theme && styles.selectedTheme,
                ]}
                onPress={() => {
                  setCurrentTheme(theme);
                  setShowThemePicker(false);
                }}
              />
            ))}
          </View>
        )}

        {/* Message Options Modal */}
        <Modal
          transparent={true}
          visible={showMessageMenu}
          onRequestClose={() => setShowMessageMenu(false)}
        >
          <TouchableOpacity 
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setShowMessageMenu(false)}
          >
            <View style={[
              styles.messageMenu, 
              { backgroundColor: themes[currentTheme].bubbleIn }
            ]}>
              <TouchableOpacity 
                style={styles.menuOption}
                onPress={() => {
                  setShowMessageMenu(false);
                  deleteMessage();
                }}
              >
                <Ionicons 
                  name="trash" 
                  size={20} 
                  color="#FF3B30" 
                  style={styles.menuIcon}
                />
                <Text style={[
                  styles.menuOptionText,
                  { color: '#FF3B30' }
                ]}>
                  Delete
                </Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.menuOption}
                onPress={() => setShowMessageMenu(false)}
              >
                <Ionicons 
                  name="close" 
                  size={20} 
                  color={themes[currentTheme].textIn} 
                  style={styles.menuIcon}
                />
                <Text style={[
                  styles.menuOptionText,
                  { color: themes[currentTheme].textIn }
                ]}>
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {selectedUser ? renderChat() : renderInbox()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noMessagesContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  noMessagesText: {
    fontSize: 16,
    textAlign: 'center',
  },
  inboxContainer: { 
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 16 : 50,
    elevation: 5,
    zIndex: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: { 
    fontSize: 22, 
    fontWeight: 'bold', 
    color: '#fff',
    marginLeft: 10,
  },
  themePicker: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 15,
    elevation: 3,
    borderBottomWidth: 1,
    zIndex: 5,
  },
  themeOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginHorizontal: 5,
  },
  selectedTheme: {
    borderWidth: 3,
    borderColor: '#fff',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 25,
    paddingHorizontal: 15,
    height: 45,
    elevation: 2,
    marginBottom: 10,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchBar: {
    flex: 1,
    fontSize: 16,
  },
  inboxList: {
    paddingBottom: 20,
  },
  inboxItem: {
    flexDirection: 'row',
    padding: 15,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 15,
  },
  userImage: { 
    width: 55, 
    height: 55, 
    borderRadius: 27.5,
    borderWidth: 2,
  },
  statusIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 15,
    height: 15,
    borderRadius: 7.5,
    borderWidth: 2,
  },
  messagePreview: { 
    flex: 1,
    justifyContent: 'center',
  },
  userName: { 
    fontWeight: '600', 
    fontSize: 16,
    marginBottom: 3,
  },
  latestMessage: { 
    fontSize: 14,
  },
  rightSection: { 
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  messageTime: { 
    fontSize: 12,
    marginBottom: 3,
  },
  unreadBadge: {
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  unreadText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  chatContainer: { 
    flex: 1,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 15 : 50,
    elevation: 5,
    zIndex: 10,
  },
  backButton: { 
    marginRight: 10,
  },
  chatUserImage: { 
    width: 40, 
    height: 40, 
    borderRadius: 20,
    borderWidth: 2,
  },
  chatUserInfo: {
    flex: 1,
    marginLeft: 15,
  },
  chatUserName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  chatUserStatus: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: 10,
  },
  messagesContent: {
    paddingVertical: 15,
  },
  messageBubble: {
    padding: 12,
    marginVertical: 6,
    borderRadius: 18,
    maxWidth: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  messageImage: {
    width: 200,
    height: 200,
    borderRadius: 10,
    marginBottom: 8,
  },
  messageText: { 
    fontSize: 16,
  },
  messageFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 3,
  },
  timeStamp: {
    fontSize: 11,
  },
  seenIcon: {
    marginLeft: 5,
  },
  messageMenuButton: {
    marginLeft: 5,
    padding: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    paddingBottom: Platform.OS === 'ios' ? 25 : 20,
    borderTopWidth: 1,
    elevation: 5,
  },
  themeButton: {
    padding: 8,
    marginRight: 5,
  },
  input: {
    flex: 1,
    minHeight: 45,
    maxHeight: 100,
    paddingHorizontal: 15,
    borderRadius: 25,
    borderWidth: 1,
    fontSize: 16,
    paddingTop: Platform.OS === 'ios' ? 10 : 5,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  messageMenu: {
    width: '60%',
    borderRadius: 10,
    padding: 10,
    elevation: 5,
  },
  menuOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 15,
  },
  menuIcon: {
    marginRight: 15,
  },
  menuOptionText: {
    fontSize: 16,
  },
});

export default ChatScreen;