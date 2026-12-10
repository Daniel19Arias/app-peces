import { StatusBar } from 'expo-status-bar';
import DemoScreen from './src/screens/DemoScreen';

export default function App() {
  return (
    <>
      <DemoScreen />
      <StatusBar style="auto" />
    </>
  );
}
