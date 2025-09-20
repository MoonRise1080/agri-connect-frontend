import axios from "axios";

const baseUrl = import.meta.env.VITE_BASE_API;
console.log(baseUrl);

export const getUserProfile = async () => {
    try {
        const response = await axios.get(`${baseUrl}/api/profile`, {
            headers: {
                Authorization: `Bearer ${localStorage.getItem('token')}` // or cookie token
            }
        });

        return response.data;
    } catch(error) {
        console.error("Error fetching user profile:", error);
    }
};

export const updateProfile = async (data) => {
    try {
        console.log(`${baseUrl}/api/profile/update`);
        const response = await axios.put(`${baseUrl}/api/profile/update`, data, {
            headers: {
                Authorization:`Bearer ${localStorage.getItem('token')}`,
            }
        });
        return response.data;
    } catch(error) {
        console.error("Error updating profile:", error);
    }
};