import axios, { AxiosError } from "axios";
import { createAsyncThunk } from "@reduxjs/toolkit";
import { Attraction } from "@/types/attraction";
import type { RootState } from "./index";

const API_BASE_URL = "/api/attractions";

const getAllAttractions = createAsyncThunk<
  Attraction[],
  void,
  { rejectValue: string; state: RootState }
>(
  "attraction/getAllAttractions",
  async (_, thunkAPI) => {
    try {
      const res = await axios.get(`${API_BASE_URL}`);
      if (res.data.data) {
        return res.data.data;
      }
      return [];
    } catch (err) {
      if (err instanceof AxiosError) {
        const message =
          (err.response && err.response.data && err.response.data.message) ||
          err.message ||
          err.toString();
        return thunkAPI.rejectWithValue(message);
      }
      throw err;
    }
  },
  {
    condition: (_, { getState }) => {
      const { user, attraction } = getState();
      return (
        Boolean(user.user) &&
        !attraction.isLoading &&
        attraction.attractions.length === 0
      );
    },
  },
);

export default getAllAttractions;
