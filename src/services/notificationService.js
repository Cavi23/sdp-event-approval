const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

export const sendNotification = async (userId, message, token) => {
  try {
    const response = await fetch(`${API_URL}/notifications/send`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ user_id: userId, message }),
    });
    if (!response.ok) throw new Error("Failed to send notification");
    return await response.json();
  } catch (error) {
    console.error("Error sending notification:", error);
    throw error;
  }
};

export const getUserNotifications = async (token) => {
  try {
    const response = await fetch(`${API_URL}/users/notifications`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
    if (!response.ok) throw new Error("Failed to fetch notifications");
    return await response.json();
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return [];
  }
};
