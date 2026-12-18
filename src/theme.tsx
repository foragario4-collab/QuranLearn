import React, { createContext, useContext } from "react";
import { useColorScheme } from "react-native";

export type Theme = {
  dark: boolean;
  bg: string;
  ink: string;
  muted: string;
  green: string;
  soft: string;
  line: string;
  right: string;
  wrong: string;
  onGreen: string;
};

const light: Theme = {
  dark: false,
  bg: "#ffffff",
  ink: "#141917",
  muted: "#636c66",
  green: "#26623e",
  soft: "#f2f5f3",
  line: "#e3e8e5",
  right: "#128044",
  wrong: "#c32d38",
  onGreen: "#ffffff",
};

const dark: Theme = {
  dark: true,
  bg: "#121714",
  ink: "#ffffff",
  muted: "#acbbb0",
  green: "#9adaae",
  soft: "#202a23",
  line: "#2b362e",
  right: "#128044",
  wrong: "#c32d38",
  onGreen: "#121714",
};

const ThemeContext = createContext<Theme>(light);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const scheme = useColorScheme();
  return (
    <ThemeContext.Provider value={scheme === "dark" ? dark : light}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);

export const ARABIC = "AmiriQuran_400Regular";
