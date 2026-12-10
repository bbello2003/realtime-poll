import { NextResponse } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase/admin";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Get poll ID from URL
    const { id } = await params;

    if (!UUID_REGEX.test(id)) {
      return NextResponse.json(
        { error: "Invalid poll ID" },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdmin();

    // 2. Find poll
    const { data: poll, error: pollError } = await supabase
      .from("polls")
      .select("id, question, created_at")
      .eq("id", id)
      .maybeSingle();

    if (pollError) {
      console.error("Get poll error:", pollError);

      return NextResponse.json(
        { error: "Failed to get poll" },
        { status: 500 }
      );
    }

    if (!poll) {
      return NextResponse.json(
        { error: "Poll not found" },
        { status: 404 }
      );
    }

    // 3. Get poll options
    const { data: options, error: optionsError } =
      await supabase
        .from("options")
        .select("id, option_text, vote_count")
        .eq("poll_id", id)
        .order("created_at", { ascending: true });

    if (optionsError) {
      console.error("Get options error:", optionsError);

      return NextResponse.json(
        { error: "Failed to get poll options" },
        { status: 500 }
      );
    }

    // 4. Return poll and options
    return NextResponse.json({
      poll: {
        ...poll,
        options,
      },
    });
  } catch (error) {
    console.error("Get poll error:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
