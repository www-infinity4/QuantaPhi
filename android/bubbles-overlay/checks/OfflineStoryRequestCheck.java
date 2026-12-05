package org.quantaphi.bubbles;
final class OfflineStoryRequestCheck {
    private static void check(boolean ok) { if (!ok) throw new AssertionError(); }
    public static void main(String[] args) {
        String prompt = "Once upon a time; $(echo test)";
        String[] command = OfflineStoryRequest.arguments(prompt);
        check(command.length == 9);
        check(command[0].equals("30"));
        check(command[1].endsWith("/bubbles-local"));
        check(command[2].endsWith("/stories15M.bin"));
        check(command[3].equals("-z"));
        check(command[4].endsWith("/tokenizer.bin"));
        check(command[5].equals("-n") && command[6].equals("100"));
        check(command[7].equals("-i") && command[8].equals(prompt));
        for (String invalid : new String[]{null, " ", "a\u0000b", "a".repeat(241)}) {
            try { OfflineStoryRequest.arguments(invalid); throw new AssertionError("accepted invalid input"); }
            catch (IllegalArgumentException expected) { }
        }
        check(OfflineStoryRequest.acceptsResult("a", "a", 0, -1, "A story"));
        check(!OfflineStoryRequest.acceptsResult("a", "b", 0, -1, "A story"));
        check(!OfflineStoryRequest.acceptsResult("a", "a", 124, -1, "partial"));
        check(!OfflineStoryRequest.acceptsResult("a", "a", 0, 1, "A story"));
        check(!OfflineStoryRequest.acceptsResult("a", "a", 0, -1, " "));
        check(!OfflineStoryRequest.acceptsResult("a", "a", 0, -1, "x".repeat(4097)));
        System.out.println("Offline story command and receipt checks passed");
    }
}
