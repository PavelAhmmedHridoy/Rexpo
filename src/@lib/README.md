# @lib/ - React Utility Libraries

React-focused utility functions and services for the web target.

## Modules

- `api.ts` - Fetch-based API client with get/post/put/delete methods
- `format.ts` - Formatting utilities (dates, currency, numbers, timestamps)

## Usage

```tsx
import { api } from "@/lib/api";
import { formatDate, formatCurrency } from "@/lib/format";

function MyComponent() {
  const formattedDate = formatDate(new Date());
  const formattedPrice = formatCurrency(49.99);
  
  const data = await api.get("/users", { page: 1 });
  
  return <div>{formattedDate} - {formattedPrice}</div>;
}
```

## Target Mapping

- React: `template/react/src/lib/`
- Expo: `template/expo/lib/`
