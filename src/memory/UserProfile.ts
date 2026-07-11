export interface UserProfileData {
  name: string;
  language: string;
  preferences: Record<string, string>;
}

export class UserProfile {
  private data: UserProfileData = {
    name: "Lotus",
    language: "Hindi",
    preferences: {}
  };

  constructor(initialData?: Partial<UserProfileData>) {
    if (initialData) {
      this.data = { ...this.data, ...initialData };
    }
  }

  getProfile(): UserProfileData {
    return this.data;
  }

  updateProfile(updates: Partial<UserProfileData>) {
    this.data = { ...this.data, ...updates };
  }

  setPreference(key: string, value: string) {
    this.data.preferences[key] = value;
  }

  getPreference(key: string): string | undefined {
    return this.data.preferences[key];
  }
}
