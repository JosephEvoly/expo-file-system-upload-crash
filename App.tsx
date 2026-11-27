import { File, Paths, UploadType } from 'expo-file-system';
import * as LegacyFileSystem from 'expo-file-system/legacy';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Button, ScrollView, StyleSheet, Text, View } from 'react-native';

// Any URL that accepts a PUT. The crash happens before any request is sent.
const UPLOAD_URL = 'https://httpbin.org/put';

function makeFile() {
  const file = new File(Paths.cache, `upload-${Date.now()}.txt`);
  file.create();
  file.write('hello from expo-file-system');
  return file;
}

type Run = () => Promise<number>;

const RUNS: { title: string; run: Run }[] = [
  {
    title: 'File.upload() — default session (background): crashes',
    run: async () => {
      const result = await makeFile().upload(UPLOAD_URL, {
        httpMethod: 'PUT',
        uploadType: UploadType.BINARY_CONTENT,
      });
      return result.status;
    },
  },
  {
    title: "File.upload() — sessionType: 'foreground': works",
    run: async () => {
      const result = await makeFile().upload(UPLOAD_URL, {
        httpMethod: 'PUT',
        uploadType: UploadType.BINARY_CONTENT,
        sessionType: 'foreground',
      });
      return result.status;
    },
  },
  {
    title: 'legacy uploadAsync() — default session (background): crashes',
    run: async () => {
      const result = await LegacyFileSystem.uploadAsync(UPLOAD_URL, makeFile().uri, {
        httpMethod: 'PUT',
        uploadType: LegacyFileSystem.FileSystemUploadType.BINARY_CONTENT,
      });
      return result.status;
    },
  },
  {
    title: 'legacy uploadAsync() — FOREGROUND session: works',
    run: async () => {
      const result = await LegacyFileSystem.uploadAsync(UPLOAD_URL, makeFile().uri, {
        httpMethod: 'PUT',
        uploadType: LegacyFileSystem.FileSystemUploadType.BINARY_CONTENT,
        sessionType: LegacyFileSystem.FileSystemSessionType.FOREGROUND,
      });
      return result.status;
    },
  },
];

export default function App() {
  const [log, setLog] = useState<string[]>([]);
  const append = (line: string) => setLog((lines) => [...lines, line]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>expo-file-system 58.0.15 upload crash (iOS)</Text>
      <Text style={styles.hint}>
        Relaunch the app after a crash: it happens on the first background upload of a launch.
      </Text>
      {RUNS.map(({ title, run }) => (
        <View key={title} style={styles.button}>
          <Button
            title={title}
            onPress={async () => {
              append(`→ ${title}`);
              try {
                append(`  HTTP ${await run()}`);
              } catch (error) {
                append(`  error: ${String(error)}`);
              }
            }}
          />
        </View>
      ))}
      {log.map((line, index) => (
        <Text key={index} style={styles.log}>
          {line}
        </Text>
      ))}
      <StatusBar style="auto" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    paddingTop: 80,
    gap: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  hint: {
    color: '#555',
  },
  button: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#ccc',
    borderRadius: 8,
  },
  log: {
    fontFamily: 'Menlo',
    fontSize: 12,
  },
});
