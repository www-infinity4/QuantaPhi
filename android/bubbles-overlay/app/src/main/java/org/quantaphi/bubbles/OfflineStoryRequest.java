package org.quantaphi.bubbles;

/** Fixed local story generation command; no shell or tool authority. */
final class OfflineStoryRequest {
    static final String HOME = "/data/data/com.termux/files/home";
    static final String COMMAND = "/data/data/com.termux/files/usr/bin/timeout";
    private static final String ROOT = HOME + "/.infinity/local-ai/";
    static String[] arguments(String prompt) {
        if (prompt == null || prompt.trim().isEmpty() || prompt.length() > 240 || prompt.indexOf(0) >= 0)
            throw new IllegalArgumentException("Enter a story starter (1-240 characters).");
        return new String[]{"30", ROOT + "bubbles-local", ROOT + "stories15M.bin", "-z", ROOT + "tokenizer.bin", "-n", "100", "-i", prompt};
    }
    static boolean acceptsResult(String expected, String received, int exit, int service, String output) {
        return expected != null && expected.equals(received) && exit == 0 && service == -1
            && output != null && !output.trim().isEmpty() && output.length() <= 4096;
    }
    private OfflineStoryRequest() {}
}
