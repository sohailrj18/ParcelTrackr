import axios from "axios";
import { API_BASE_URL } from "../config/api";

const AxiosPublic = axios.create({
  baseURL: API_BASE_URL,
});

const useAxiosPublic = () => {
  return AxiosPublic;
};

export default useAxiosPublic;
