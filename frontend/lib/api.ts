import { treaty } from "@elysiajs/eden";
import type { App } from "../index";

// Type-safe API client
export const api = treaty<App>(window.location.origin);

// Usage examples:
// const { data } = await api.api.hello.get()
// const { data } = await api.api.hello({ name: 'world' }).get()
// const { data } = await api.api.echo.post({ message: 'test' })
