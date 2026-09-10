import { ReactNode, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { goBack } from "../../utils/navigation";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { fonts, ColorScheme } from "../../constants/theme";
import { useTheme } from "../../context/ThemeContext";

type Progress = {
  current: number;
  total: number;
};

type Props = {
  title: string;
  subtitle?: string;
  accentText?: string;
  children?: ReactNode;
  cta?: ReactNode;
  footer?: ReactNode;
  showBack?: boolean;
  onBack?: () => void;
  progress?: Progress;
  testID?: string;
};

export default function AuthScreenShell({
  title,
  subtitle,
  accentText,
  children,
  cta,
  footer,
  showBack = true,
  onBack,
  progress,
  testID,
}: Props) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const handleBack = onBack ?? (() => goBack("/settings"));

  return (
    <SafeAreaView style={s.safe} edges={["top", "bottom"]} testID={testID}>
      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={s.header}>
          {showBack ? (
            <TouchableOpacity
              onPress={handleBack}
              style={s.backBtn}
              accessibilityLabel="Go back"
              testID="auth-back"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="chevron-back" size={20} color={colors.text} />
            </TouchableOpacity>
          ) : null}

          {progress ? (
            <View
              style={[s.progressRow, showBack && s.progressRowAfterBack]}
              testID="auth-progress"
            >
              <View style={s.progressTrack}>
                {Array.from({ length: progress.total }, (_, index) => (
                  <View
                    key={index}
                    style={[
                      s.progressSegment,
                      index < progress.current && s.progressSegmentFilled,
                    ]}
                  />
                ))}
              </View>
              <Text style={s.progressLabel}>
                Step {progress.current} of {progress.total}
              </Text>
            </View>
          ) : null}
        </View>

        <ScrollView
          style={s.flex}
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={s.title}>{title}</Text>
          {subtitle ? <Text style={s.subtitle}>{subtitle}</Text> : null}
          {accentText ? <Text style={s.accent}>{accentText}</Text> : null}
          {children ? <View style={s.body}>{children}</View> : null}
        </ScrollView>

        {cta || footer ? (
          <View style={s.bottom}>
            {cta}
            {footer ? <View style={s.footer}>{footer}</View> : null}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function createStyles(colors: ColorScheme) {
  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.background,
    },
    flex: {
      flex: 1,
    },
    header: {
      paddingHorizontal: 24,
      paddingTop: 4,
    },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.elevated,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    progressRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingTop: 8,
    },
    progressRowAfterBack: {
      paddingTop: 16,
    },
    progressTrack: {
      flex: 1,
      flexDirection: "row",
      gap: 6,
    },
    progressSegment: {
      flex: 1,
      height: 3,
      borderRadius: 2,
      backgroundColor: colors.elevated,
    },
    progressSegmentFilled: {
      backgroundColor: colors.amber,
    },
    progressLabel: {
      fontFamily: fonts.body,
      fontSize: 12,
      color: colors.muted,
    },
    scroll: {
      flexGrow: 1,
      paddingHorizontal: 24,
      paddingTop: 28,
      paddingBottom: 16,
    },
    title: {
      fontFamily: fonts.display,
      fontSize: 42,
      lineHeight: 44,
      letterSpacing: 1.2,
      color: colors.text,
      textAlign: "center",
    },
    subtitle: {
      marginTop: 10,
      fontFamily: fonts.body,
      fontSize: 15,
      lineHeight: 22,
      color: colors.subtext,
      textAlign: "center",
    },
    accent: {
      marginTop: 6,
      fontFamily: fonts.bodySemi,
      fontSize: 16,
      color: colors.amber,
      textAlign: "center",
    },
    body: {
      marginTop: 32,
      gap: 16,
    },
    bottom: {
      paddingHorizontal: 24,
      paddingTop: 8,
      paddingBottom: 8,
      gap: 16,
    },
    footer: {
      alignItems: "center",
      paddingBottom: 4,
    },
  });
}
