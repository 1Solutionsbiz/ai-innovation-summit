
import nodeApi from "./nodeApi";

export interface Admin {
  id: number;
  name: string;
  email: string;
}

export const loginAdmin = async (
  email: string,
  password: string
) => {
  const response = await nodeApi.post("auth/login", {
    email,
    password,
  });

  return response.data;
};

export const getCurrentAdmin = async () => {
  const response = await nodeApi.get("auth/me");

  return response.data;
};

export const logoutAdmin = async () => {
  const response = await nodeApi.post("auth/logout");

  return response.data;
};
