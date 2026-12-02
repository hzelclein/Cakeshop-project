package config

import (
	"bufio"
	"os"
	"strconv"
	"strings"
	"sync"
)

type Config struct {
	App struct {
		Env        string
		Debug      bool
		URL        string
		Key        string
		ForceHTTPS bool
	}
	DB struct {
		Host     string
		Port     string
		Database string
		Username string
		Password string
	}
	CORS struct {
		AllowedOrigins  []string
		AllowPrivateLAN bool
	}
	RateLimit struct {
		Enabled bool
		Global  struct {
			Max    int
			Window int
		}
		Auth struct {
			Max    int
			Window int
		}
	}
	Cloudinary struct {
		CloudName    string
		UploadPreset string
		APIKey       string
		APISecret    string
	}
	Google struct {
		Enabled      bool
		ClientID     string
		ClientSecret string
		RedirectURL  string
	}
	FrontendURL string
	Port        string
	AdminEmail  string
	AdminPass   string
	AdminName   string
}

var (
	cfg  *Config
	once sync.Once
)

func Load() *Config {
	once.Do(func() {
		cfg = &Config{}
		env := loadEnv(".env")

		cfg.App.Env = getEnv(env, "APP_ENV", "production")
		cfg.App.Debug = getEnv(env, "APP_DEBUG", "false") == "true"
		cfg.App.URL = getEnv(env, "APP_URL", "http://localhost:8080")
		cfg.App.Key = getEnv(env, "APP_KEY", "")
		cfg.App.ForceHTTPS = getEnv(env, "FORCE_HTTPS", "false") == "true"

		cfg.DB.Host = getEnv(env, "DB_HOST", "127.0.0.1")
		cfg.DB.Port = getEnv(env, "DB_PORT", "3306")
		cfg.DB.Database = getEnv(env, "DB_DATABASE", "")
		cfg.DB.Username = getEnv(env, "DB_USERNAME", "")
		cfg.DB.Password = getEnv(env, "DB_PASSWORD", "")

		origins := strings.Split(getEnv(env, "CORS_ALLOWED_ORIGINS", ""), ",")
		for _, o := range origins {
			o = strings.TrimSpace(o)
			if o != "" {
				cfg.CORS.AllowedOrigins = append(cfg.CORS.AllowedOrigins, o)
			}
		}
		cfg.CORS.AllowPrivateLAN = getEnv(env, "CORS_ALLOW_PRIVATE_LAN", "false") == "true"

		// Values are configurable via .env (RATE_LIMIT_GLOBAL_MAX/WINDOW,
		// RATE_LIMIT_AUTH_MAX/WINDOW). Windows are in seconds.
		cfg.RateLimit.Enabled = getEnv(env, "RATE_LIMIT_ENABLED", "true") == "true"
		cfg.RateLimit.Global.Max = getEnvInt(env, "RATE_LIMIT_GLOBAL_MAX", 600)
		cfg.RateLimit.Global.Window = getEnvInt(env, "RATE_LIMIT_GLOBAL_WINDOW", 60)
		cfg.RateLimit.Auth.Max = getEnvInt(env, "RATE_LIMIT_AUTH_MAX", 30)
		cfg.RateLimit.Auth.Window = getEnvInt(env, "RATE_LIMIT_AUTH_WINDOW", 60)

		cfg.Cloudinary.CloudName = getEnv(env, "CLOUDINARY_CLOUD_NAME", "")
		cfg.Cloudinary.UploadPreset = getEnv(env, "CLOUDINARY_UPLOAD_PRESET", "")
		cfg.Cloudinary.APIKey = getEnv(env, "CLOUDINARY_API_KEY", "")
		cfg.Cloudinary.APISecret = getEnv(env, "CLOUDINARY_API_SECRET", "")

		cfg.Google.Enabled = getEnv(env, "GOOGLE_OAUTH_ENABLED", "false") == "true"
		cfg.Google.ClientID = getEnv(env, "GOOGLE_CLIENT_ID", "")
		cfg.Google.ClientSecret = getEnv(env, "GOOGLE_CLIENT_SECRET", "")
		cfg.Google.RedirectURL = getEnv(env, "GOOGLE_REDIRECT_URL", "")

		cfg.FrontendURL = getEnv(env, "FRONTEND_URL", "http://localhost:5173")

		cfg.Port = getEnv(env, "PORT", "8080")
		cfg.AdminEmail = getEnv(env, "ADMIN_EMAIL", "")
		cfg.AdminPass = getEnv(env, "ADMIN_PASSWORD", "")
		cfg.AdminName = getEnv(env, "ADMIN_NAME", "")
	})
	return cfg
}

func loadEnv(path string) map[string]string {
	env := make(map[string]string)
	f, err := os.Open(path)
	if err != nil {
		return env
	}
	defer f.Close()
	scanner := bufio.NewScanner(f)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		if idx := strings.Index(line, "="); idx > 0 {
			key := strings.TrimSpace(line[:idx])
			val := strings.TrimSpace(line[idx+1:])
			env[key] = val
		}
	}
	return env
}

func getEnv(env map[string]string, key, fallback string) string {
	if v, ok := env[key]; ok && v != "" {
		return v
	}
	return fallback
}

// getEnvInt returns an integer env value; non-numeric or missing values fall
// back to the provided default.
func getEnvInt(env map[string]string, key string, fallback int) int {
	v, ok := env[key]
	if !ok || v == "" {
		return fallback
	}
	n, err := strconv.Atoi(v)
	if err != nil || n < 1 {
		return fallback
	}
	return n
}
