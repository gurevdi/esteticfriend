module.exports = {
  apps: [{
    name: "esteticfriend",
    cwd: "/var/www/esteticfriend",
    script: "node_modules/next/dist/bin/next",
    args: "start -p 5000 -H 0.0.0.0",
    env: {
      NODE_ENV: "production",
      PORT: "5000",
      APP_URL: "http://185.130.249.15:5000",
    },
    max_memory_restart: "600M",
  }],
};
