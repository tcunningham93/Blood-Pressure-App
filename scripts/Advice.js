function advicePage() {

    if (localStorage.getItem("tbRecords") === null) {

        alert("No records exist.");
        $(location).attr("href", "#pageMenu");
    }
    else {

        var tbRecords = JSON.parse(
            localStorage.getItem("tbRecords")
        );

        tbRecords.sort(compareDates);

        var latest = tbRecords[tbRecords.length - 1];

        var systolic = parseFloat(latest.Systolic);

        var c = document.getElementById(
            "AdviceCanvas"
        );

        var ctx = c.getContext("2d");

        ctx.fillStyle = "#c0c0c0";
        ctx.fillRect(0, 0, 550, 550);

        ctx.font = "22px Arial";

        drawAdviceCanvas(ctx, systolic);
    }
}

function drawAdviceCanvas(ctx, systolic) {

    ctx.fillStyle = "black";

    ctx.fillText(
        "Current Blood Pressure: " +
        systolic +
        " mmHg",
        25,
        320
    );

    var level = "";
    var advice = "";

    if (systolic < 120) {

        level = "NORMAL";
        advice =
            "Maintain healthy lifestyle habits.";
    }
    else if (systolic < 130) {

        level = "ELEVATED";
        advice =
            "Monitor regularly and reduce sodium intake.";
    }
    else if (systolic < 140) {

        level = "STAGE 1";
        advice =
            "Consider lifestyle changes and consult your physician.";
    }
    else if (systolic < 180) {

        level = "STAGE 2";
        advice =
            "Consult your physician soon.";
    }
    else {

        level = "CRISIS";
        advice =
            "Seek immediate medical attention.";
    }

    ctx.fillText(
        "Blood Pressure Category: " +
        level,
        25,
        360
    );

    ctx.fillText(
        advice,
        25,
        400
    );

    bloodPressureMeter(systolic);
}

function bloodPressureMeter(bp) {

    var cg =
        new RGraph.CornerGauge(
            "AdviceCanvas",
            0,
            200,
            bp
        )
        .Set("chart.colors.ranges",
            [
                [0, 119, "green"],
                [120, 129, "yellow"],
                [130, 139, "orange"],
                [140, 200, "red"]
            ]);

    drawMeter(cg);
}

function drawMeter(g) {

    g.Set(
        "chart.value.text.units.post",
        " mmHg"
    )
    .Set(
        "chart.value.text.boxed",
        false
    )
    .Set(
        "chart.value.text.size",
        14
    )
    .Set(
        "chart.value.text.font",
        "Verdana"
    )
    .Set(
        "chart.value.text.bold",
        true
    )
    .Set(
        "chart.shadow.offsetx",
        5
    )
    .Set(
        "chart.shadow.offsety",
        5
    )
    .Set(
        "chart.title",
        "BLOOD PRESSURE"
    )
    .Set(
        "chart.radius",
        250
    )
    .Set(
        "chart.centerx",
        50
    )
    .Set(
        "chart.centery",
        250
    )
    .Draw();
}