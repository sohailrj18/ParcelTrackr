import axios from "axios";
import { API_BASE_URL } from "../config/api";
import { demoMode } from "../Firebase/firebase.config";
import { createDemoAdapter } from "../config/demo-api";

const AxiosPublic = axios.create({
  baseURL: API_BASE_URL,
  ...(demoMode ? { adapter: createDemoAdapter } : {}),
});

const useAxiosPublic = () => {
  return AxiosPublic;
};

export default useAxiosPublic;
