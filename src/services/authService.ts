
import api from "./api";

export interface Admin {
  id: number;
  name: string;
  email: string;
}

export const loginAdmin = async (
  email: string,
  password: string
) => {
  const response = await api.post("auth/login.php", {
    email,
    password,
  });

  return response.data;
};

export const getCurrentAdmin = async () => {
  const response = await api.get("auth/me.php");
  return response.data;
};

export const logoutAdmin = async () => {
  const response = await api.post("auth/logout.php");
  return response.data;
};
