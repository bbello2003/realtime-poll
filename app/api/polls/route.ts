import { NextResponse } from "next/server";
import { createSupabaseAdmin } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    // 1. Get data from request body
    const body = await request.json();

    const question =
      typeof body.question === "string"
        ? body.question.trim()
        : "";

    const options: string[] = Array.isArray(body.options)
      ? body.options
          .filter((item: unknown): item is string =>
            typeof item === "string"
          )
          .map((item: string) => item.trim())
      : [];

    // 2. Validate input
    if (question.length < 3 || question.length > 200) {
      return NextResponse.json(
        { error: "Question must be 3-200 characters" },
        { status: 400 }
      );
    }

    if (
      options.length < 2 ||
      options.length > 6 ||
      options.some((option) => option.length < 1 || option.length > 80)
    ) {
      return NextResponse.json(
        { error: "Please provide 2-6 valid options" },
        { status: 400 }
      );
    }

    const normalizedOptions = options.map((option) =>
      option.toLowerCase()
    );

    if (new Set(normalizedOptions).size !== options.length) {
      return NextResponse.json(
        { error: "Options must be unique" },
        { status: 400 }
      );
    }

    // 3. Connect to Supabase
    const supabase = createSupabaseAdmin();

    // 4. Insert poll
    const { data: poll, error: pollError } = await supabase
      .from("polls")
      .insert({ question })
      .select("id, question, created_at")
      .single();

    if (pollError || !poll) {
      console.error("Create poll error:", pollError);

      return NextResponse.json(
        { error: "Failed to create poll" },
        { status: 500 }
      );
    }

    // 5. Insert options
    const { data: createdOptions, error: optionsError } =
      await supabase
        .from("options")
        .insert(
          options.map((option) => ({
            poll_id: poll.id,
            option_text: option,
          }))
        )
        .select("id, option_text, vote_count");

    if (optionsError) {
      console.error("Create options error:", optionsError);

      // Roll back the poll if options cannot be created
      await supabase
        .from("polls")
        .delete()
        .eq("id", poll.id);

      return NextResponse.json(
        { error: "Failed to create poll options" },
        { status: 500 }
      );
    }

    // 6. Return response
    return NextResponse.json(
      {
        message: "Poll created successfully",
        poll: {
          ...poll,
          options: createdOptions,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create poll error:", error);

    return NextResponse.json(
      { error: "Invalid request" },
      { status: 400 }
    );
  }
}