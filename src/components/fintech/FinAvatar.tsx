import React, { useMemo, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { GREEN } from "../../screens/groups/groupUi";

type Props = {
  uri?: string | null;
  name?: string | null;
  size?: number;
  bg?: string;
  textColor?: string;
  borderColor?: string;
};

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || "";

function normalizeAvatarUri(uri?: string | null) {
  if (!uri) return "";

  const clean = String(uri).trim();

  if (!clean) return "";

  if (clean.startsWith("http://") || clean.startsWith("https://")) {
    return clean;
  }

  if (clean.startsWith("/")) {
    return `${API_BASE_URL}${clean}`;
  }

  return `${API_BASE_URL}/${clean}`;
}

function initials(name?: string | null) {
  const clean = String(name || "").trim();

  if (!clean) return "";

  const parts = clean.split(/\s+/);

  if (parts.length === 1) {
    return parts[0].slice(0, 1).toUpperCase();
  }

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function FinAvatar({
  uri,
  name,
  size = 42,
  bg = "rgba(78,236,165,0.18)",
  textColor = GREEN,
  borderColor = "rgba(78,236,165,0.30)",
}: Props) {
  const [broken, setBroken] = useState(false);

  const avatarUri = useMemo(() => normalizeAvatarUri(uri), [uri]);
  const label = initials(name);

  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
          borderColor,
        },
      ]}
    >
      {avatarUri && !broken ? (
        <Image
          source={{ uri: avatarUri }}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
          }}
          resizeMode="cover"
          onError={() => {
            console.log("Avatar load failed:", avatarUri);
            setBroken(true);
          }}
        />
      ) : label ? (
        <Text
          style={[
            styles.initials,
            {
              color: textColor,
              fontSize: size * 0.34,
            },
          ]}
        >
          {label}
        </Text>
      ) : (
        <Ionicons name="person-outline" size={size * 0.46} color={textColor} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  initials: {
    fontFamily: "Faustina_700Bold",
  },
});
