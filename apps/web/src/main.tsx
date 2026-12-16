import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource-variable/geist";
import "@fontsource-variable/manrope";
import "@designcodeio/threeui/style.css";
import "./index.css";
import { Providers } from "@/app/providers";
import { AppRouter } from "@/app/router";
import { registerServiceWorker } from "@/lib/push";

void registerServiceWorker();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Providers>
        <AppRouter />
      </Providers>
    </BrowserRouter>
  </React.StrictMode>,
);
