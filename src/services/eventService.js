const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

export const getAllEvents = async (token) => {
  try {
    const response = await fetch(`${API_URL}/admin/events`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    if (!response.ok) throw new Error("Failed to fetch events");
    return await response.json();
  } catch (error) {
    console.error("Error fetching events:", error);
    return [];
  }
};

export const getMyEvents = async (token) => {
  try {
    const response = await fetch(`${API_URL}/users/events`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    if (!response.ok) throw new Error("Failed to fetch events");
    return await response.json();
  } catch (error) {
    console.error("Error fetching events:", error);
    return [];
  }
};

export const submitEvent = async (formData, token) => {
  try {
    const response = await fetch(`${API_URL}/users/submit`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        // Note: Content-Type is set automatically for FormData
      },
      body: formData,
    });
    if (!response.ok) throw new Error("Failed to submit event");
    return await response.json();
  } catch (error) {
    console.error("Error submitting event:", error);
    throw error;
  }
};

export const uploadPaymentPDF = async (eventId, file, token) => {
  try {
    const formData = new FormData();
    formData.append("payment", file);

    const response = await fetch(`${API_URL}/users/upload-payment-pdf/${eventId}`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
      body: formData,
    });
    if (!response.ok) throw new Error("Failed to upload payment PDF");
    return await response.json();
  } catch (error) {
    console.error("Error uploading payment PDF:", error);
    throw error;
  }
};

export const payOnline = async (eventId, token) => {
  try {
    const response = await fetch(`${API_URL}/users/pay-online/${eventId}`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
    if (!response.ok) throw new Error("Failed to process online payment");
    return await response.json();
  } catch (error) {
    console.error("Error processing online payment:", error);
    throw error;
  }
};

export const updateEventStatus = async (eventId, status, token, message = null) => {
  try {
    let endpoint = "approve";
    if (status === "rejected") endpoint = "reject";
    if (status === "payment_required") endpoint = "require-payment";
    const response = await fetch(`${API_URL}/admin/${endpoint}/${eventId}`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status, message }),
    });
    if (!response.ok) throw new Error("Failed to update event status");
    return await response.json();
  } catch (error) {
    console.error("Error updating event status:", error);
    throw error;
  }
};

export const updateEventFeedback = async (eventId, message, token) => {
  try {
    const response = await fetch(`${API_URL}/admin/update-feedback/${eventId}`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message }),
    });
    if (!response.ok) throw new Error("Failed to update feedback");
    return await response.json();
  } catch (error) {
    console.error("Error updating feedback:", error);
    throw error;
  }
};



export const getCalendarData = async (token) => {
  try {
    const response = await fetch(`${API_URL}/users/calendar-data`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    if (!response.ok) throw new Error("Failed to fetch calendar data");
    return await response.json();
  } catch (error) {
    console.error("Error fetching calendar data:", error);
    return [];
  }
};

// Alias for compatibility
export const getCalendarState = getCalendarData;

export const submitReport = async (reportData, token) => {
  try {
    const response = await fetch(`${API_URL}/reports/submit`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(reportData),
    });
    if (!response.ok) throw new Error("Failed to submit report");
    return await response.json();
  } catch (error) {
    console.error("Error submitting report:", error);
    throw error;
  }
};

export const markAllReportsViewed = async (token) => {
  try {
    const response = await fetch(`${API_URL}/reports/view-all`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    if (!response.ok) throw new Error("Failed to mark reports as viewed");
    return await response.json();
  } catch (error) {
    console.error("Error marking reports as viewed:", error);
    throw error;
  }
};

export const updateProfilePicture = async (file, token) => {
  const formData = new FormData();
  formData.append("avatar", file);
  try {
    const response = await fetch(`${API_URL}/users/update-profile-pic`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
      body: formData,
    });
    if (!response.ok) throw new Error("Failed to update profile picture");
    return await response.json();
  } catch (error) {
    console.error("Error updating profile picture:", error);
    throw error;
  }
};

export const getAllReports = async (token) => {
  try {
    const response = await fetch(`${API_URL}/reports/all`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    if (!response.ok) throw new Error("Failed to fetch reports");
    return await response.json();
  } catch (error) {
    console.error("Error fetching reports:", error);
    return [];
  }
};

export const markReportViewed = async (reportId, token) => {
  try {
    const response = await fetch(`${API_URL}/reports/view/${reportId}`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    if (!response.ok) throw new Error("Failed to mark report as viewed");
    return await response.json();
  } catch (error) {
    console.error("Error marking report as viewed:", error);
    throw error;
  }
};

export const getMyReports = async (token) => {
  try {
    const response = await fetch(`${API_URL}/reports/my`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    if (!response.ok) throw new Error("Failed to fetch my reports");
    return await response.json();
  } catch (error) {
    console.error("Error fetching my reports:", error);
    return [];
  }
};

export const getUserProfile = async (token) => {
  try {
    const response = await fetch(`${API_URL}/users/profile`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    if (!response.ok) throw new Error("Failed to fetch profile");
    return await response.json();
  } catch (error) {
    console.error("Error fetching profile:", error);
    throw error;
  }
};



export const getAuditLogs = async (token) => {
  try {
    const response = await fetch(`${API_URL}/admin/audit-logs`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    if (!response.ok) throw new Error("Failed to fetch audit logs");
    return await response.json();
  } catch (error) {
    console.error("Error fetching audit logs:", error);
    return [];
  }
};

export const updateEvent = async (eventId, eventData, token) => {
  try {
    const response = await fetch(`${API_URL}/users/update/${eventId}`, {
      method: "PUT",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(eventData),
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update event");
    }
    return await response.json();
  } catch (error) {
    console.error("Error updating event:", error);
    throw error;
  }
};

export const cancelEvent = async (eventId, token) => {
  try {
    const response = await fetch(`${API_URL}/users/cancel/${eventId}`, {
      method: "DELETE",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to cancel event");
    }
    return await response.json();
  } catch (error) {
    console.error("Error cancelling event:", error);
    throw error;
  }
};

// --- EMERGENCY REQUEST SERVICES ---

export const submitEmergencyRequest = async (data, token) => {
  try {
    const response = await fetch(`${API_URL}/users/emergency`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error("Failed to submit emergency request");
    return await response.json();
  } catch (error) {
    console.error("Error submitting emergency request:", error);
    throw error;
  }
};

export const getMyEmergencyRequests = async (token) => {
  try {
    const response = await fetch(`${API_URL}/users/emergency`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    if (!response.ok) throw new Error("Failed to fetch emergency requests");
    return await response.json();
  } catch (error) {
    console.error("Error fetching emergency requests:", error);
    return [];
  }
};

export const getAllEmergencyRequests = async (token) => {
  try {
    const response = await fetch(`${API_URL}/admin/emergency-requests`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    if (!response.ok) throw new Error("Failed to fetch all emergency requests");
    return await response.json();
  } catch (error) {
    console.error("Error fetching all emergency requests:", error);
    return [];
  }
};

export const reviewEmergencyRequest = async (id, status, feedback, token) => {
  try {
    const response = await fetch(`${API_URL}/admin/emergency-review/${id}`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status, feedback }),
    });
    if (!response.ok) throw new Error("Failed to review emergency request");
    return await response.json();
  } catch (error) {
    console.error("Error reviewing emergency request:", error);
    throw error;
  }
};

export const getMonthlyReport = async (token) => {
  try {
    const response = await fetch(`${API_URL}/admin/reports/monthly`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    if (!response.ok) throw new Error("Failed to fetch monthly report");
    return await response.json();
  } catch (error) {
    console.error("Error fetching monthly report:", error);
    return [];
  }
};

export const getYearlyReport = async (token) => {
  try {
    const response = await fetch(`${API_URL}/admin/reports/yearly`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    if (!response.ok) throw new Error("Failed to fetch yearly report");
    return await response.json();
  } catch (error) {
    console.error("Error fetching yearly report:", error);
    return [];
  }
};

export const blockDate = async (data, token) => {
  try {
    const response = await fetch(`${API_URL}/admin/block-date`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) {
        let errorData = { message: "Failed to block date" };
        try {
            errorData = await response.json();
        } catch (e) {
            console.error("Non-JSON error response received");
        }
        throw new Error(errorData.message || `Server error (${response.status})`);
    }
    return await response.json();
  } catch (error) {
    console.error("Error blocking date:", error);
    throw error;
  }
};

export const getBlockedDates = async (token) => {
  try {
    const response = await fetch(`${API_URL}/admin/blocked-dates`, {
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (!response.ok) throw new Error("Failed to fetch blocked dates");
    return await response.json();
  } catch (error) {
    console.error("Error fetching blocked dates:", error);
    return [];
  }
};

export const unblockDate = async (id, token) => {
  try {
    const response = await fetch(`${API_URL}/admin/block-date/${id}`, {
      method: "DELETE",
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (!response.ok) throw new Error("Failed to unblock date");
    return await response.json();
  } catch (error) {
    console.error("Error unblocking date:", error);
    throw error;
  }
};

export const updateBlockDate = async (id, data, token) => {
  try {
    const response = await fetch(`${API_URL}/admin/block-date/${id}`, {
      method: "PUT",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error("Failed to update block");
    return await response.json();
  } catch (error) {
    console.error("Error updating block:", error);
    throw error;
  }
};

export const getAllUsers = async (token) => {
  try {
    const response = await fetch(`${API_URL}/admin/users`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
      },
    });
    if (!response.ok) throw new Error("Failed to fetch users");
    return await response.json();
  } catch (error) {
    console.error("Error fetching users:", error);
    return [];
  }
};

export const updateUserRole = async (userId, role, token) => {
  try {
    const response = await fetch(`${API_URL}/admin/update-role/${userId}`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ role }),
    });
    if (!response.ok) throw new Error("Failed to update user role");
    return await response.json();
  } catch (error) {
    console.error("Error updating user role:", error);
    throw error;
  }
};
