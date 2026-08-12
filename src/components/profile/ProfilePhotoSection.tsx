import { ReactNode, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  fonts,
  ColorScheme,
} from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import ProfileAvatar from "../ProfileAvatar";

type Props = {
  name: string;
  email: string;
  children?: ReactNode;
};

export default function ProfilePhotoSection({ name, email, children }: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  const handleChangePhoto = () => {
    Alert.alert("Change photo", "Photo upload is coming soon.");
  };

  return (
    <View style={s.wrap} testID="profile-photo-section">
      <View style={s.avatarWrap}>
        <ProfileAvatar
          name={name}
          email={email}
          size={96}
          testID="profile-avatar"
        />
        <TouchableOpacity
          style={s.cameraBadge}
          onPress={handleChangePhoto}
          accessibilityLabel="Change photo"
          testID="profile-change-photo-badge"
          activeOpacity={0.85}
        >
          <Ionicons name="camera-outline" size={14} color={colors.amber} />
        </TouchableOpacity>
      </View>
      <TouchableOpacity
        onPress={handleChangePhoto}
        testID="profile-change-photo"
        accessibilityRole="button"
        accessibilityLabel="Change photo"
      >
        <Text style={s.changeLabel}>Change photo</Text>
      </TouchableOpacity>
      {children}
    </View>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    wrap: {
      alignItems: "center",
      paddingTop: 12,
      paddingBottom: 8,
      gap: 12,
    },
    avatarWrap: {
      position: "relative",
    },
    cameraBadge: {
      position: "absolute",
      right: 0,
      bottom: 0,
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: colors.background,
      borderWidth: 1.5,
      borderColor: colors.amber,
      alignItems: "center",
      justifyContent: "center",
    },
    changeLabel: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      color: colors.amber,
    },
  });
}
