// "Xem trước" for the PDF export (report §4.7.4: the parent checks the content before sharing).
// Renders the exact HTML that expo-print turns into the PDF, in a WebView inside a sheet, so it
// works on phones where the system Print service is turned off. No network: html only,
// navigation away from the document is blocked.
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors, space } from '@/theme/tokens';
import { Sheet } from './Sheet';
import { Button, T } from './ui';

export function PdfPreview({ html, onClose }: { html: string; onClose: () => void }) {
  return (
    <Sheet visible onClose={onClose} height="94%">
      <View style={{ flex: 1, gap: space.sm, paddingHorizontal: space.lg }}>
        <T v="h1">Xem trước</T>
        <View
          style={{
            flex: 1,
            borderWidth: 1,
            borderColor: colors.line,
            backgroundColor: colors.white,
          }}
        >
          <WebView
            originWhitelist={['about:*']}
            source={{ html }}
            onShouldStartLoadWithRequest={(r) => r.url.startsWith('about:')}
            javaScriptEnabled={false}
            setSupportMultipleWindows={false}
            style={{ flex: 1 }}
          />
        </View>
        <Button
          label="Đóng"
          variant="secondary"
          onPress={onClose}
          style={{ marginBottom: space.md }}
        />
      </View>
    </Sheet>
  );
}
