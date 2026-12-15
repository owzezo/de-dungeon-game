package nl.schoolproject.release;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

public final class TerminalLauncher {

    private static final String GAME_MAIN = "nl.schoolproject.DungeonGame.Main";
    private static final String STARTED_IN_TERMINAL = "DUNGEONGAME_IN_TERMINAL";

    private TerminalLauncher() {
    }

    public static void main(String[] args) throws Exception {
        boolean hasTerminal = System.console() != null || System.getenv(STARTED_IN_TERMINAL) != null;
        if (hasTerminal) {
            startGame(args);
            return;
        }
        Path saveFolder = saveFolder();
        Files.createDirectories(saveFolder);
        String operatingSystem = System.getProperty("os.name").toLowerCase();
        if (operatingSystem.contains("mac")) {
            openMacTerminal(saveFolder);
        } else if (operatingSystem.contains("win")) {
            openWindowsConsole(saveFolder);
        } else {
            openLinuxTerminal(saveFolder);
        }
    }

    private static void startGame(String[] args) throws Exception {
        Class.forName(GAME_MAIN).getMethod("main", String[].class).invoke(null, (Object) args);
    }

    private static Path saveFolder() {
        Path home = Path.of(System.getProperty("user.home"));
        String operatingSystem = System.getProperty("os.name").toLowerCase();
        if (operatingSystem.contains("mac")) {
            return home.resolve("Library/Application Support/DungeonGame");
        }
        if (operatingSystem.contains("win") && System.getenv("APPDATA") != null) {
            return Path.of(System.getenv("APPDATA"), "DungeonGame");
        }
        return home.resolve(".local/share/DungeonGame");
    }

    private static String javaExecutable() {
        String name = System.getProperty("os.name").toLowerCase().contains("win") ? "java.exe" : "java";
        return Path.of(System.getProperty("java.home"), "bin", name).toString();
    }

    private static String quoted(String text) {
        return "'" + text.replace("'", "'\\''") + "'";
    }

    private static void openMacTerminal(Path saveFolder) throws IOException {
        Path script = saveFolder.resolve("play.command");
        String content = String.join("\n",
                "#!/bin/bash",
                "cd " + quoted(saveFolder.toString()),
                "printf '\\e]0;De Dungeon Game\\a\\e[8;45;160t'",
                "clear",
                "export " + STARTED_IN_TERMINAL + "=1",
                "exec " + quoted(javaExecutable()) + " -cp " + quoted(System.getProperty("java.class.path"))
                        + " " + TerminalLauncher.class.getName(),
                "");
        Files.writeString(script, content);
        script.toFile().setExecutable(true);
        new ProcessBuilder("open", "-a", "Terminal", script.toString()).start();
    }

    private static void openWindowsConsole(Path saveFolder) throws IOException {
        ProcessBuilder console = new ProcessBuilder("cmd", "/c", "start", "\"De Dungeon Game\"",
                javaExecutable(), "-cp", System.getProperty("java.class.path"), TerminalLauncher.class.getName());
        console.environment().put(STARTED_IN_TERMINAL, "1");
        console.directory(saveFolder.toFile()).start();
    }

    private static void openLinuxTerminal(Path saveFolder) throws IOException {
        List<String> gameCommand = List.of(javaExecutable(), "-cp", System.getProperty("java.class.path"),
                TerminalLauncher.class.getName());
        for (String terminal : List.of("x-terminal-emulator", "gnome-terminal", "konsole", "kitty", "xterm")) {
            if (isOnPath(terminal)) {
                List<String> command = new java.util.ArrayList<>(List.of(terminal, "--"));
                if (terminal.equals("xterm") || terminal.equals("x-terminal-emulator") || terminal.equals("konsole")) {
                    command.set(1, "-e");
                }
                command.addAll(gameCommand);
                ProcessBuilder process = new ProcessBuilder(command).directory(saveFolder.toFile());
                process.environment().put(STARTED_IN_TERMINAL, "1");
                process.start();
                return;
            }
        }
    }

    private static boolean isOnPath(String program) {
        String path = System.getenv("PATH");
        if (path == null) {
            return false;
        }
        for (String folder : path.split(File.pathSeparator)) {
            if (Files.isExecutable(Path.of(folder, program))) {
                return true;
            }
        }
        return false;
    }
}
