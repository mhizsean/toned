import { useEffect, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
} from "react-native";
import { ColorScheme, fonts, radius } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";
import { useProfileStore } from "../../store/profileStore";
import { avatarImageUrl } from "../../utils/avatarUrl";
import BottomSheet from "../BottomSheet";

type Props = {
  visible: boolean;
  selectedId: string | null;
  onClose: () => void;
  onSelect: (avatarId: string | null) => void;
};

export default function AvatarPickerSheet({
  visible,
  selectedId,
  onClose,
  onSelect,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const avatars = useProfileStore((state) => state.avatars);
  const loadAvatars = useProfileStore((state) => state.loadAvatars);

  useEffect(() => {
    if (!visible || avatars.length > 0) return;
    void loadAvatars();
  }, [visible, avatars.length, loadAvatars]);

  return (
    <BottomSheet visible={visible} onClose={onClose} maxHeight="80%">
      <View style={s.container} testID="avatar-picker-sheet">
        <View style={s.header}>
          <View style={s.headerCopy}>
            <Text style={s.title}>CHOOSE AVATAR</Text>
            <Text style={s.subtitle}>
              Pick one of the Toned portraits. You can change it anytime.
            </Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            testID="avatar-picker-close"
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Text style={s.done}>DONE</Text>
          </TouchableOpacity>
        </View>

        {avatars.length === 0 ? (
          <View style={s.empty} testID="avatar-picker-loading">
            <ActivityIndicator color={colors.amber} />
            <Text style={s.emptyText}>Loading portraits…</Text>
          </View>
        ) : (
          <ScrollView contentContainerStyle={s.grid}>
            <TouchableOpacity
              style={[s.cell, selectedId == null && s.cellSelected]}
              onPress={() => onSelect(null)}
              testID="avatar-picker-initials"
              accessibilityLabel="Use initials"
            >
              <View style={s.initialsFallback}>
                <Text style={s.initialsText}>Aa</Text>
              </View>
              <Text style={s.cellLabel}>Initials</Text>
            </TouchableOpacity>
            {avatars.map((avatar) => {
              const selected = selectedId === avatar.id;
              return (
                <TouchableOpacity
                  key={avatar.id}
                  style={[s.cell, selected && s.cellSelected]}
                  onPress={() => onSelect(avatar.id)}
                  testID={`avatar-picker-${avatar.id}`}
                  accessibilityLabel={`Select ${avatar.id}`}
                  accessibilityState={{ selected }}
                >
                  <Image
                    source={{ uri: avatarImageUrl(avatar.id) }}
                    style={s.image}
                  />
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>
    </BottomSheet>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    container: {
      flex: 1,
      minHeight: 0,
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: 16,
      gap: 16,
    },
    headerCopy: {
      flex: 1,
      minWidth: 0,
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 22,
      color: colors.text,
      letterSpacing: 1.5,
      lineHeight: 24,
    },
    subtitle: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.subtext,
      marginTop: 6,
      lineHeight: 18,
    },
    done: {
      fontFamily: fonts.bodySemi,
      fontSize: 14,
      letterSpacing: 1,
      color: colors.amber,
      marginTop: 4,
    },
    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 12,
      paddingBottom: 16,
    },
    cell: {
      width: "30%",
      aspectRatio: 1,
      borderRadius: radius.md,
      borderWidth: 2,
      borderColor: "transparent",
      overflow: "hidden",
    },
    cellSelected: {
      borderColor: colors.amber,
    },
    image: {
      width: "100%",
      height: "100%",
    },
    initialsFallback: {
      flex: 1,
      backgroundColor: colors.amber,
      alignItems: "center",
      justifyContent: "center",
    },
    initialsText: {
      fontFamily: fonts.display,
      fontSize: 22,
      color: "#0A0A0A",
    },
    cellLabel: {
      position: "absolute",
      bottom: 6,
      alignSelf: "center",
      fontFamily: fonts.bodySemi,
      fontSize: 10,
      color: "#0A0A0A",
    },
    empty: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 40,
      gap: 12,
    },
    emptyText: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: colors.muted,
    },
  });
}
