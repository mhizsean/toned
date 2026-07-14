import { View, Text, Image, StyleSheet } from "react-native";
import { fonts } from "../constants/theme";

export const PRELOAD_DURATION_MS = 2000;

export default function PreloadScreen() {
  return (
    <View style={styles.container} testID="preload-screen">
      <Image
        source={require("../../assets/logo.png")}
        style={styles.logo}
        resizeMode="contain"
        accessibilityLabel="Toned logo"
      />
      <Text style={styles.brand}>TONED</Text>
      <Text style={styles.tagline}>YOUR BODY · YOUR DATA · YOUR PLAN</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  logo: {
    width: 300,
    height: 300,
  },
  brand: {
    marginTop: -70,
    fontFamily: fonts.display,
    fontSize: 52,
    lineHeight: 52,
    letterSpacing: 6,
    color: "#FFFFFF",
    textAlign: "center",
  },
  tagline: {
    marginTop: 16,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 2.4,
    color: "#8A8A8A",
    textAlign: "center",
  },
});
