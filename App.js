// App.js
import React, { useMemo, useState, useCallback, useRef } from "react";
import { NavigationContainer, DarkTheme, DefaultTheme, useTheme } from "@react-navigation/native";
import { createMaterialTopTabNavigator } from "@react-navigation/material-top-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import {
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  StatusBar,
  TextInput,
  useColorScheme,
} from "react-native";
import { bookContent } from "./bookContent";
import { hinoContent } from "./hinoContent";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { abcjsBase64 } from "./assets/abcjs-base64";

const Stack = createNativeStackNavigator();
const Tab = createMaterialTopTabNavigator();

const normalizeString = (str) =>
  str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

// Pre-computed search indexes (avoid normalizing 66 books / 486 hinos on every keystroke)
const ALL_BOOKS = Object.keys(bookContent).map((bookId) => ({
  id: bookId,
  num: Number(bookId),
  title: bookContent[bookId].title,
  normTitle: normalizeString(bookContent[bookId].title),
}));

const ALL_HINOS = Object.keys(hinoContent).map((hinoId) => ({
  id: hinoId,
  title: hinoContent[hinoId].title,
  normTitle: normalizeString(hinoContent[hinoId].title),
}));

// Home Screen Component (Book Selection)
const HomeScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const colorScheme = useColorScheme();
  const [searchQuery, setSearchQuery] = useState("");

  const handleBookPress = (bookId) => {
    navigation.navigate("ChapterSelection", { bookId });
    setSearchQuery("");
  };

  const { oldTestament, newTestament } = useMemo(() => {
    const q = normalizeString(searchQuery.trim());
    const filtered = q ? ALL_BOOKS.filter((b) => b.normTitle.includes(q)) : ALL_BOOKS;
    return {
      oldTestament: filtered.filter((b) => b.num <= 39),
      newTestament: filtered.filter((b) => b.num > 39),
    };
  }, [searchQuery]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" backgroundColor="#4A90E2" />
      <View style={styles.searchWrapper}>
        <TextInput
          style={[
            styles.searchBar,
            {
              color: colors.text,
              backgroundColor: colorScheme === "dark" ? "#333" : "#eee",
              borderColor: "#4A90E2",
            },
          ]}
          placeholder="Pesquisar livro"
          placeholderTextColor="#888"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity style={styles.clearButton} onPress={() => setSearchQuery("")}>
            <Text style={styles.clearButtonText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>
      <ScrollView
        style={{ flex: 1, width: "100%" }}
        contentContainerStyle={[styles.buttonContainer, { backgroundColor: colors.background }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Left Column */}
        <View style={styles.column}>
          <Text style={[styles.contentTitle, { color: colors.text }]}>Antigo{"\n"}Testamento</Text>
          {oldTestament.map((book) => (
            <TouchableOpacity key={book.id} style={styles.button} onPress={() => handleBookPress(book.id)}>
              <Text style={styles.buttonText}>{book.title}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Right Column */}
        <View style={styles.column}>
          <Text style={[styles.contentTitle, { color: colors.text }]}>Novo{"\n"}Testamento</Text>
          {newTestament.map((book) => (
            <TouchableOpacity key={book.id} style={styles.button} onPress={() => handleBookPress(book.id)}>
              <Text style={styles.buttonText}>{book.title}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

// Chapter Selection Screen
const ChapterSelectionScreen = ({ navigation, route }) => {
  const { colors } = useTheme();
  const { bookId } = route.params;
  const book = bookContent[bookId];

  const columns = useMemo(() => {
    const chapterIds = Object.keys(book.chapters).map((id) => parseInt(id, 10));
    return [0, 1, 2, 3].map((col) => chapterIds.filter((_, idx) => idx % 4 === col));
  }, [book]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.bookTitle, { color: colors.text }]}>Capítulos</Text>
      <ScrollView
        style={{ flex: 1, width: "100%" }}
        contentContainerStyle={[styles.buttonContainer, { backgroundColor: colors.background }]}
      >
        {columns.map((colChapters, colIdx) => (
          <View key={colIdx} style={styles.columnSmall}>
            {colChapters.map((chapterId) => (
              <TouchableOpacity
                key={chapterId}
                style={styles.button}
                onPress={() => navigation.navigate("BookContent", { bookId, chapterId })}
              >
                <Text style={styles.buttonText}>{book.chapters[chapterId]?.title || `Capítulo ${chapterId}`}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

// Book Content Screen Component
const BookContentScreen = ({ route, navigation }) => {
  const { colors } = useTheme();
  const { bookId, chapterId } = route.params;
  const chapter = bookContent[bookId].chapters[chapterId];
  const chapterIds = useMemo(
    () => Object.keys(bookContent[bookId].chapters).map((id) => parseInt(id, 10)),
    [bookId]
  );
  const currentChapterIndex = chapterIds.indexOf(chapterId);
  const isFirstChapter = currentChapterIndex <= 0;
  const isLastChapter = currentChapterIndex === chapterIds.length - 1;

  const handlePrevChapter = () => {
    if (!isFirstChapter) {
      navigation.replace("BookContent", { bookId, chapterId: chapterIds[currentChapterIndex - 1] });
    }
  };

  const handleNextChapter = () => {
    if (!isLastChapter) {
      navigation.replace("BookContent", { bookId, chapterId: chapterIds[currentChapterIndex + 1] });
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[styles.contentContainer, { flexGrow: 1, backgroundColor: colors.background }]}
    >
      <Text selectable selectionColor="rgba(74, 144, 226, 0.35)" style={[styles.contentText, { color: colors.text }]}>
        {chapter.content.split("\n").map((line, index) => {
          const trimmedLine = line.trim();
          const isVerse = /^\d/.test(trimmedLine);

          return (
            <Text key={index} style={!isVerse && trimmedLine.length > 0 ? { fontStyle: "italic", fontWeight: "bold" } : {}}>
              {line}
              {"\n"}
            </Text>
          );
        })}
      </Text>
      <View style={styles.chapterNavRow}>
        {!isFirstChapter && (
          <TouchableOpacity style={[styles.button, styles.chapterNavButton]} onPress={handlePrevChapter}>
            <Text style={styles.buttonText}>Capítulo anterior</Text>
          </TouchableOpacity>
        )}
        {!isLastChapter && (
          <TouchableOpacity style={[styles.button, styles.chapterNavButton]} onPress={handleNextChapter}>
            <Text style={styles.buttonText}>Próximo capítulo</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
};

// Home screen for Hinario (virtualized FlatList for instant 486-item scrolling & search)
const HinarioScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const colorScheme = useColorScheme();
  const [searchQuery, setSearchQuery] = useState("");

  const handleHinoPress = useCallback(
    (hinoId) => {
      navigation.navigate("HinoContent", { hinoId });
      setSearchQuery("");
    },
    [navigation]
  );

  const filteredHinos = useMemo(() => {
    const q = normalizeString(searchQuery.trim());
    if (!q) return ALL_HINOS;
    return ALL_HINOS.filter((h) => h.normTitle.includes(q));
  }, [searchQuery]);

  const renderHinoItem = useCallback(
    ({ item }) => (
      <TouchableOpacity style={styles.button} onPress={() => handleHinoPress(item.id)}>
        <Text style={styles.buttonText}>{item.title}</Text>
      </TouchableOpacity>
    ),
    [handleHinoPress]
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" backgroundColor="#4A90E2" />
      <View style={styles.searchWrapper}>
        <TextInput
          style={[
            styles.searchBar,
            {
              color: colors.text,
              backgroundColor: colorScheme === "dark" ? "#333" : "#eee",
              borderColor: "#4A90E2",
            },
          ]}
          placeholder="Pesquisar hino ou número"
          placeholderTextColor="#888"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity style={styles.clearButton} onPress={() => setSearchQuery("")}>
            <Text style={styles.clearButtonText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>
      <FlatList
        data={filteredHinos}
        keyExtractor={(item) => item.id}
        renderItem={renderHinoItem}
        style={{ flex: 1, width: "100%" }}
        contentContainerStyle={styles.hinoListContent}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={16}
        maxToRenderPerBatch={16}
        windowSize={7}
        removeClippedSubviews={true}
        ListEmptyComponent={
          <Text style={[styles.emptyText, { color: colors.text }]}>Nenhum hino encontrado.</Text>
        }
      />
    </View>
  );
};

// Hino Content Screen Component
const HinoContentScreen = ({ route, navigation }) => {
  const { colors } = useTheme();
  const { hinoId } = route.params;
  const hino = hinoContent[hinoId];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[styles.contentContainer, { flexGrow: 1, backgroundColor: colors.background }]}
    >
      <Text selectable selectionColor="rgba(74, 144, 226, 0.35)" style={[styles.contentText, { color: colors.text }]}>
        {hino.content.split("\n").map((line, index) => (
          <Text key={index} style={line.startsWith("    ") ? { fontWeight: "bold" } : {}}>
            {line}
            {"\n"}
          </Text>
        ))}
      </Text>
      {Boolean(hino.abc) && (
        <TouchableOpacity
          style={[styles.button, { marginTop: 20 }]}
          onPress={() => navigation.navigate("HinoPartitura", { hinoId })}
        >
          <Text style={styles.buttonText}>Partitura</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
};

const TUNINGS = [
  { id: "C",  label: "Dó",  transpose: 0, bassOctaveDown: false },
  { id: "Bb", label: "Si♭", transpose: 2, bassOctaveDown: false },
  { id: "Eb", label: "Mi♭", transpose: 9, bassOctaveDown: true  },
  { id: "F",  label: "Fá",  transpose: 7, bassOctaveDown: true  },
];

// Hino Partitura Screen Component
const HinoPartituraScreen = ({ route }) => {
  const { colors } = useTheme();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const { hinoId } = route.params;
  const hino = hinoContent[hinoId];
  const [selectedTuning, setSelectedTuning] = useState("C");
  const webViewRef = useRef(null);

  const abcNotation =
    hino.abc ||
    `X: 999\nT: ${hino.title}\nC: CCB\nM: 4/4\nL: 1/4\nK: C\nC D E F | G A B c | c B A G | F E D C |`;

  const htmlContent = useMemo(
    () => `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=4.0, user-scalable=yes" />
        <style>
          body {
            margin: 0;
            padding: 16px 16px 32px 16px;
            background-color: ${isDark ? "#191919" : "#ffffff"};
            color: ${isDark ? "#ffffff" : "#000000"};
            display: flex;
            justify-content: center;
          }
          #paper {
            width: 100%;
            max-width: 800px;
          }
          svg {
            width: 100% !important;
            height: auto !important;
          }
          svg path, svg rect {
            fill: ${isDark ? "#ffffff" : "#000000"} !important;
            stroke: ${isDark ? "#ffffff" : "#000000"} !important;
          }
          svg text {
            fill: ${isDark ? "#ffffff" : "#000000"} !important;
            stroke: none !important;
          }
          @media (prefers-color-scheme: dark) {
            body {
              background-color: #191919 !important;
              color: #ffffff !important;
            }
            svg path, svg rect {
              fill: #ffffff !important;
              stroke: #ffffff !important;
            }
            svg text {
              fill: #ffffff !important;
              stroke: none !important;
            }
          }
        </style>
        <script src="data:text/javascript;base64,${abcjsBase64}"></script>
      </head>
      <body>
        <div id="paper"></div>
        <script type="text/javascript">
          const BASE_ABC = ${JSON.stringify(abcNotation)};
          window.renderTuning = function(transpose, bassOctaveDown) {
            try {
              const abc = bassOctaveDown
                ? BASE_ABC.replace(/^(V:[TB]\\s+clef=bass.*)$/gm, "$1 octave=-1")
                : BASE_ABC;
              ABCJS.renderAbc("paper", abc, {
                responsive: "resize",
                scale: 1.0,
                visualTranspose: transpose,
                paddingtop: 0,
                paddingbottom: 0,
                paddingright: 0,
                paddingleft: 0
              });
            } catch (e) {
              document.body.innerHTML = "<p style='color: red;'>Erro ao renderizar partitura: " + e.message + "</p>";
            }
          };
          window.renderTuning(0, false);
        </script>
      </body>
    </html>
  `,
    [abcNotation, isDark]
  );

  const handleSelectTuning = useCallback((tuning) => {
    setSelectedTuning(tuning.id);
    webViewRef.current?.injectJavaScript(
      `window.renderTuning && window.renderTuning(${tuning.transpose}, ${tuning.bassOctaveDown}); true;`
    );
  }, []);

  const handleWebViewLoadEnd = useCallback(() => {
    const active = TUNINGS.find((t) => t.id === selectedTuning);
    if (active && active.transpose !== 0) {
      webViewRef.current?.injectJavaScript(
        `window.renderTuning && window.renderTuning(${active.transpose}, ${active.bassOctaveDown}); true;`
      );
    }
  }, [selectedTuning]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={[
          styles.tuningBar,
          {
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        {TUNINGS.map((tuning) => {
          const isActive = selectedTuning === tuning.id;
          return (
            <TouchableOpacity
              key={tuning.id}
              style={[
                styles.tuningButton,
                {
                  backgroundColor: isActive ? "#4A90E2" : isDark ? "#2a2a2a" : "#eeeeee",
                  borderColor: isActive ? "#4A90E2" : colors.border,
                },
              ]}
              onPress={() => handleSelectTuning(tuning)}
            >
              <Text
                style={[
                  styles.tuningButtonText,
                  { color: isActive ? "#ffffff" : colors.text },
                ]}
              >
                {tuning.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <WebView
        ref={webViewRef}
        originWhitelist={["*"]}
        source={{ html: htmlContent }}
        style={{ flex: 1, backgroundColor: colors.background }}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        scalesPageToFit={true}
        textZoom={100}
        onLoadEnd={handleWebViewLoadEnd}
      />
    </View>
  );
};

// Stack navigator for Bíblia
const BibliaStack = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: "Bíblia CCB - Livros",
          headerTitleAlign: "center",
          headerTintColor: "#fff",
          headerStyle: {
            backgroundColor: "#4A90E2",
          },
        }}
      />
      <Stack.Screen
        name="ChapterSelection"
        component={ChapterSelectionScreen}
        options={({ route }) => ({
          title: bookContent[route.params.bookId].title,
          headerTitleAlign: "center",
          headerTintColor: "#fff",
          headerStyle: {
            backgroundColor: "#4A90E2",
          },
        })}
      />
      <Stack.Screen
        name="BookContent"
        component={BookContentScreen}
        options={({ route }) => ({
          title: `${bookContent[route.params.bookId].title} ${route.params.chapterId}`,
          headerTitleAlign: "center",
          headerTintColor: "#fff",
          headerStyle: {
            backgroundColor: "#4A90E2",
          },
        })}
      />
    </Stack.Navigator>
  );
};

const HinarioStack = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="HinarioHome"
        component={HinarioScreen}
        options={{
          title: "Hinário CCB",
          headerTitleAlign: "center",
          headerTintColor: "#fff",
          headerStyle: {
            backgroundColor: "#4A90E2",
          },
        }}
      />
      <Stack.Screen
        name="HinoContent"
        component={HinoContentScreen}
        options={({ route }) => ({
          title: hinoContent[route.params.hinoId].title,
          headerTitleAlign: "center",
          headerTintColor: "#fff",
          headerStyle: {
            backgroundColor: "#4A90E2",
          },
        })}
      />
      <Stack.Screen
        name="HinoPartitura"
        component={HinoPartituraScreen}
        options={({ route }) => {
          const idNum = Number(route.params.hinoId);
          return {
            title: idNum > 480 ? `Partitura - Coro ${idNum - 480}` : `Partitura - Hino ${idNum}`,
            headerTitleAlign: "center",
            headerTintColor: "#fff",
            headerStyle: {
              backgroundColor: "#4A90E2",
            },
          };
        }}
      />
    </Stack.Navigator>
  );
};

const MyLightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: "#ffffff",
    text: "#000000",
    card: "#4A90E2",
    primary: "#4A90E2",
    border: "#cccccc",
  },
};

const MyDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: "#191919",
    text: "#ffffff",
    card: "#4A90E2",
    primary: "#4A90E2",
    border: "#333333",
  },
};

// MainTabs Component with Safe Area Handling
const MainTabs = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      tabBarPosition="bottom"
      screenOptions={{
        swipeEnabled: false,
        tabBarStyle: {
          backgroundColor: theme.colors.background,
          borderTopColor: theme.colors.border,
          paddingBottom: insets.bottom,
        },
        tabBarActiveTintColor: "#4A90E2",
        tabBarInactiveTintColor: "#888",
        tabBarIndicatorStyle: {
          backgroundColor: "#4A90E2",
          position: "top",
        },
        tabBarLabelStyle: {
          textTransform: "none",
          fontSize: 14,
        },
      }}
    >
      <Tab.Screen
        name="Biblia"
        component={BibliaStack}
        options={{
          tabBarLabel: "Bíblia",
        }}
      />
      <Tab.Screen
        name="Hinario"
        component={HinarioStack}
        options={{
          tabBarLabel: "Hinário",
        }}
      />
    </Tab.Navigator>
  );
};

// Main App Component
const App = () => {
  const colorScheme = useColorScheme();
  const theme = colorScheme === "dark" ? MyDarkTheme : MyLightTheme;

  return (
    <SafeAreaProvider>
      <NavigationContainer theme={theme}>
        <MainTabs />
      </NavigationContainer>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    padding: 20,
    backgroundColor: "#191919",
  },
  searchWrapper: {
    width: "100%",
    position: "relative",
    marginBottom: 16,
  },
  searchBar: {
    width: "100%",
    height: 44,
    borderColor: "#4A90E2",
    borderWidth: 1,
    borderRadius: 8,
    paddingLeft: 16,
    paddingRight: 40,
    color: "#fff",
    backgroundColor: "#333",
  },
  clearButton: {
    position: "absolute",
    right: 10,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  clearButtonText: {
    color: "#888",
    fontSize: 16,
    fontWeight: "bold",
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    paddingHorizontal: 10,
    backgroundColor: "#191919",
  },
  hinoListContent: {
    paddingHorizontal: 10,
    paddingBottom: 16,
  },
  emptyText: {
    textAlign: "center",
    marginTop: 32,
    fontSize: 15,
    opacity: 0.7,
  },
  column: {
    width: "45%",
  },
  columnSmall: {
    width: "22%",
  },
  button: {
    backgroundColor: "#4A90E2",
    padding: 15,
    borderRadius: 8,
    marginVertical: 8,
    width: "100%",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  chapterNavRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 12,
  },
  chapterNavButton: {
    flex: 1,
  },
  buttonText: {
    color: "white",
    fontSize: 16,
    textAlign: "center",
    fontWeight: "500",
  },
  bookTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 16,
    color: "#fff",
  },
  contentContainer: {
    padding: 20,
    backgroundColor: "#191919",
  },
  contentTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 16,
    color: "#fff",
    textAlign: "center",
  },
  contentText: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: "left",
    color: "#fff",
  },
  tuningBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  tuningButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  tuningButtonText: {
    fontSize: 15,
    fontWeight: "600",
  },
});

export default App;
