import { useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, Image } from "react-native";
import { fonts, ColorScheme, primaryButtonLabelDark } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { getAvatarInitial } from "../utils/profile";
import { avatarImageSource, isBundledAvatarId } from "../data/profileAvatars";

type Props = {
  name: string;
  email?: string;
  size?: number;
  avatarId?: string | null;
  testID?: string;
};

export default function ProfileAvatar({
  name,
  email = "",
  size = 48,
  avatarId,
  testID,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors, size), [colors, size]);
  const initial = getAvatarInitial(name, email);
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = isBundledAvatarId(avatarId) && !imageFailed;

  useEffect(() => {
    setImageFailed(false);
  }, [avatarId]);

  if (showImage && avatarId) {
    return (
      <Image
        source={avatarImageSource(avatarId)}
        style={s.avatar}
        testID={testID}
        accessibilityLabel="Profile photo"
        onError={() => setImageFailed(true)}
      />
    );
  }

  return (
    <View style={s.avatar} testID={testID} accessibilityLabel={`Avatar ${initial}`}>
      <Text style={s.initial}>{initial}</Text>
    </View>
  );
}

function createStyles(colors: ColorScheme, size: number) {
  return StyleSheet.create({
    avatar: {
      width: size,
      height: size,
      borderRadius: size / 2,
      backgroundColor: colors.amber,
      alignItems: "center",
      justifyContent: "center",
    },
    initial: {
      fontFamily: fonts.display,
      fontSize: size * 0.48,
      lineHeight: size * 0.52,
      color: primaryButtonLabelDark,
      textAlign: "center",
    },
  });
}
