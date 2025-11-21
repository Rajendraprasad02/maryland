import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

export const fetchMail = createAsyncThunk(
  "mail/fetchMail",
  async (userId: string, { rejectWithValue }) => {
    try {
      const res = await fetch(`http://40.90.201.0:4000/api/users/${userId}`);
      if (!res.ok) throw new Error("Failed to get mail");

      const data = await res.json();
      console.log(data, "data");

      // ✅ Return both email (mail) and username
      return {
           id: data.id,
        mail: data.email,
        username: data.username,
      };
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

interface MailState {
  id: number | null
  mail: string | null;
  username: string | null;
  loading: boolean;
  error: string | null;
}

const initialState: MailState = {
  id: null,
  mail: null,
  username: null,
  loading: false,
  error: null,
};

const mailSlice = createSlice({
  name: "mail",
  initialState,
  reducers: {
    clearMail: (state) => {
      state.id = null;
      state.mail = null;
      state.username = null;
      state.error = null;
      localStorage.removeItem("username"); // optional cleanup
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMail.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMail.fulfilled, (state, action) => {
        state.loading = false;
        state.id = action.payload.id;
        state.mail = action.payload.mail;
        state.username = action.payload.username;

        // ✅ store username in localStorage for persistence fallback
        localStorage.setItem("username", action.payload.username);
      })
      .addCase(fetchMail.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearMail } = mailSlice.actions;
export default mailSlice.reducer;
