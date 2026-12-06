package main

import (
	"log/slog"
	"net/http"
	"os"

	"github.com/prometheus/client_golang/prometheus/promhttp"
)

func main() {

	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))
	slog.SetDefault(logger)

	http.Handle("/metrics", promhttp.Handler())

	http.HandleFunc("/order", func(w http.ResponseWriter, r *http.Request) {
		logger.Info("Processing order",
			slog.String("method", r.Method),
			slog.String("path", r.URL.Path),
			slog.String("client_ip", r.RemoteAddr),
		)

		w.WriteHeader(http.StatusCreated)
		w.Write([]byte(`{"status": "ordered"}`))

	})

	logger.Info("Order service starting", slog.String("port", "8080"))

	if err := http.ListenAndServe(":8080", nil); err != nil {
		logger.Error("Server failed to start", "error", err)
	}

}
