# @components/ - React UI Components

React-focused UI components for the web target.

## Components

- `Button.tsx` - Button with variants (primary, secondary, outline)
- `Card.tsx` - Card container with title, content, and optional footer
- `Input.tsx` - Input field with label and error state

## Usage

```tsx
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Input } from "@/components/Input";

function MyComponent() {
  return (
    <Card title="My Card">
      <Input label="Name" />
      <Button label="Submit" variant="primary" />
    </Card>
  );
}
```

## Target Mapping

- React: `template/react/src/components/`
- Expo: `template/expo/components/`
